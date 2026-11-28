import { createClient } from "@supabase/supabase-js";
import { validateSave, type GameState } from "./engine";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabase-config";

export type AccountHooks = {
  getGame(): GameState | null;
  setGame(game: GameState): void;
  notify(message: string): void;
  render(): void;
};

type Result<T = unknown> = Promise<{
  data: T;
  error: { code?: string; message: string } | null;
}>;
export type AccountClient = {
  auth: {
    getSession(): Result<{ session: Session | null }>;
    onAuthStateChange(
      callback: (event: string, session: Session | null) => void,
    ): { data: { subscription: { unsubscribe(): void } } };
    signUp(credentials: {
      email: string;
      password: string;
      options?: { emailRedirectTo: string };
    }): Result<{ session: Session | null }>;
    signInWithPassword(credentials: {
      email: string;
      password: string;
    }): Result<{ session: Session | null }>;
    signOut(): Result;
    resetPasswordForEmail(
      email: string,
      options: { redirectTo: string },
    ): Result;
    updateUser(attributes: { password: string }): Result;
  };
  from(table: string): {
    select(columns: string): { maybeSingle(): Result<CloudRow | null> };
  };
  rpc(name: string, args?: Record<string, unknown>): Result;
};

type Session = { user: { id: string; email?: string } };
type CloudRow = { payload: unknown; revision: number; updated_at: string };
type Choice = {
  local: GameState | null;
  cloud: GameState | null;
  revision: number;
  updatedAt?: string;
};
type Phase =
  | "signed-out"
  | "loading"
  | "choice"
  | "ready"
  | "conflict"
  | "offline"
  | "recovery";

let client: AccountClient | null = null;
let hooks: AccountHooks | null = null;
let session: Session | null = null;
let phase: Phase = "signed-out";
let choice: Choice | null = null;
let revision = 0;
let debounceMs = 650;
let timer: ReturnType<typeof setTimeout> | null = null;
let queued: { game: GameState; epoch: number; userId: string } | null = null;
let chain: Promise<void> = Promise.resolve();
let unsubscribe: (() => void) | null = null;
let deleteConfirm = false;
let loadedUser = "";
let authEpoch = 0;

const esc = (value: unknown) =>
  String(value ?? "").replace(
    /[&<>'"]/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[
        character
      ]!,
  );
const clone = (game: GameState) => structuredClone(game);
const isConflict = (error: { code?: string; message: string }) =>
  error.code === "40001" || /conflict|revision/i.test(error.message);
const redirectUrl = () =>
  typeof location === "undefined"
    ? ""
    : `${location.origin}${location.pathname}`;

function message(error: { message: string }): string {
  if (/invalid login credentials/i.test(error.message))
    return "Adresa sau parola nu corespund unui cont.";
  if (/email not confirmed/i.test(error.message))
    return "Confirmă mai întâi adresa din mesajul primit.";
  if (/already registered/i.test(error.message))
    return "Există deja un cont pentru această adresă.";
  if (/password/i.test(error.message))
    return "Parola nu respectă cerințele contului.";
  if (/network|fetch|offline/i.test(error.message))
    return "Conexiunea nu este disponibilă. Progresul local rămâne în siguranță.";
  return "Operația nu a putut fi încheiată. Încearcă din nou.";
}

function refresh() {
  hooks?.render();
}
function sameAccount(epoch: number, userId: string): boolean {
  return authEpoch === epoch && session?.user.id === userId;
}
function invalidateAccountWork(): void {
  authEpoch += 1;
  queued = null;
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
}

async function readCloud(): Promise<CloudRow | null> {
  if (!client) return null;
  const { data, error } = await client
    .from("game_saves")
    .select("payload,revision,updated_at")
    .maybeSingle();
  if (error) throw error;
  return data;
}

async function establish(next: Session): Promise<void> {
  if (session?.user.id !== next.user.id) invalidateAccountWork();
  session = next;
  if (
    loadedUser === next.user.id &&
    phase !== "offline" &&
    phase !== "recovery"
  )
    return;
  loadedUser = next.user.id;
  phase = "loading";
  choice = null;
  const epoch = authEpoch;
  const userId = next.user.id;
  refresh();
  try {
    const row = await readCloud();
    if (!sameAccount(epoch, userId)) return;
    const local = hooks?.getGame() ?? null;
    const cloud = row ? validateSave(row.payload) : null;
    if (row && !cloud) {
      phase = "offline";
      hooks?.notify(
        "Salvarea din cloud nu este validă și nu a fost aplicată. Progresul local a rămas neschimbat.",
      );
    } else if (local && cloud) {
      choice = {
        local: clone(local),
        cloud: clone(cloud),
        revision: row!.revision,
        updatedAt: row!.updated_at,
      };
      phase = "choice";
    } else if (cloud) {
      revision = row!.revision;
      hooks?.setGame(clone(cloud));
      phase = "ready";
    } else if (local) {
      choice = { local: clone(local), cloud: null, revision: 0 };
      phase = "choice";
    } else {
      revision = 0;
      phase = "ready";
    }
  } catch (error) {
    if (!sameAccount(epoch, userId)) return;
    phase = "offline";
    hooks?.notify(message(error as { message: string }));
  }
  refresh();
}

async function showConflict(
  local: GameState,
  epoch: number,
  userId: string,
): Promise<void> {
  queued = null;
  try {
    const row = await readCloud();
    if (!sameAccount(epoch, userId)) return;
    const cloud = row ? validateSave(row.payload) : null;
    choice = {
      local: clone(local),
      cloud: cloud ? clone(cloud) : null,
      revision: row?.revision ?? 0,
      updatedAt: row?.updated_at,
    };
  } catch {
    if (!sameAccount(epoch, userId)) return;
    choice = { local: clone(local), cloud: null, revision };
  }
  phase = "conflict";
  hooks?.notify(
    "Sincronizarea s-a oprit: salvarea cloud s-a schimbat pe alt dispozitiv. Alege ce progres continui.",
  );
  refresh();
}

function parseRevision(data: unknown): number | null {
  const value = Array.isArray(data) ? data[0] : data;
  const candidate =
    typeof value === "object" && value !== null && "revision" in value
      ? (value as { revision: unknown }).revision
      : value;
  const number = Number(candidate);
  return Number.isInteger(number) && number > 0 ? number : null;
}

async function write(
  game: GameState,
  expected = revision,
  epoch = authEpoch,
  userId = session?.user.id ?? "",
): Promise<boolean> {
  if (!client || !session) return false;
  try {
    const { data, error } = await client.rpc("save_game", {
      p_payload: game,
      p_expected_revision: expected,
    });
    if (!sameAccount(epoch, userId)) return false;
    if (error) {
      if (isConflict(error)) await showConflict(game, epoch, userId);
      else {
        phase = "offline";
        hooks?.notify(message(error));
        refresh();
      }
      return false;
    }
    const next = parseRevision(data);
    if (!next) throw new Error("Revizie invalidă");
    revision = next;
    phase = "ready";
    refresh();
    return true;
  } catch (error) {
    if (!sameAccount(epoch, userId)) return false;
    phase = "offline";
    hooks?.notify(message(error as { message: string }));
    refresh();
    return false;
  }
}

async function flush(): Promise<void> {
  const pending = queued;
  queued = null;
  if (
    !pending ||
    phase !== "ready" ||
    !sameAccount(pending.epoch, pending.userId)
  )
    return;
  await write(pending.game, revision, pending.epoch, pending.userId);
  if (queued && phase === "ready") await flush();
}

export function queueCloudSave(game: GameState): void {
  if (!validateSave(game) || !session || phase !== "ready") return;
  queued = { game: clone(game), epoch: authEpoch, userId: session.user.id };
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    chain = chain.then(flush, flush);
  }, debounceMs);
}

export function initAccount(
  nextHooks: AccountHooks,
  options: { client?: AccountClient; debounceMs?: number } = {},
): () => void {
  unsubscribe?.();
  invalidateAccountWork();
  hooks = nextHooks;
  client =
    options.client ??
    (createClient(SUPABASE_URL, SUPABASE_KEY) as unknown as AccountClient);
  debounceMs = options.debounceMs ?? 650;
  session = null;
  phase = "signed-out";
  choice = null;
  revision = 0;
  queued = null;
  deleteConfirm = false;
  loadedUser = "";
  const instanceEpoch = authEpoch;
  const listener = client.auth.onAuthStateChange((event, nextSession) => {
    if (event === "PASSWORD_RECOVERY") {
      session = nextSession;
      phase = "recovery";
      refresh();
      return;
    }
    if (event === "SIGNED_OUT" || !nextSession) {
      if (event === "SIGNED_OUT") {
        invalidateAccountWork();
        session = null;
        phase = "signed-out";
        choice = null;
        revision = 0;
        loadedUser = "";
        refresh();
      }
      return;
    }
    if (event === "SIGNED_IN" || event === "INITIAL_SESSION")
      void establish(nextSession);
  });
  unsubscribe = () => listener.data.subscription.unsubscribe();
  void client.auth.getSession().then(({ data, error }) => {
    if (authEpoch !== instanceEpoch || session) return;
    if (error) nextHooks.notify(message(error));
    else if (data.session) void establish(data.session);
  });
  const ownUnsubscribe = unsubscribe;
  return () => {
    ownUnsubscribe?.();
    if (unsubscribe === ownUnsubscribe) {
      unsubscribe = null;
      invalidateAccountWork();
      session = null;
    }
  };
}

function field(target: HTMLElement, selector: string, trim = true): string {
  const root =
    target.closest?.(".account-panel") ??
    (typeof document === "undefined" ? null : document);
  const value = root?.querySelector<HTMLInputElement>(selector)?.value ?? "";
  return trim ? value.trim() : value;
}

export async function handleAccountAction(
  action: string,
  target: HTMLElement,
  suppliedHooks: AccountHooks = hooks!,
): Promise<boolean> {
  if (!client || !suppliedHooks) return false;
  const actionEpoch = authEpoch;
  const actionUserId = session?.user.id ?? "";
  const email = field(target, "#account-email");
  const password = field(target, "#account-password", false);
  const newPassword = field(target, "#account-new-password", false);
  try {
    if (action === "account-signup" || action === "account-signin") {
      if (!email || !password) {
        suppliedHooks.notify("Completează adresa și parola.");
        return true;
      }
      const result =
        action === "account-signup"
          ? await client.auth.signUp({
              email,
              password,
              options: { emailRedirectTo: redirectUrl() },
            })
          : await client.auth.signInWithPassword({ email, password });
      if (result.error) suppliedHooks.notify(message(result.error));
      else if (action === "account-signup" && !result.data.session)
        suppliedHooks.notify(
          "Contul a fost creat. Verifică mesajul de confirmare dacă proiectul solicită confirmarea adresei.",
        );
      return true;
    }
    if (action === "account-reset") {
      if (!email) {
        suppliedHooks.notify("Introdu adresa contului.");
        return true;
      }
      const { error } = await client.auth.resetPasswordForEmail(email, {
        redirectTo: redirectUrl(),
      });
      suppliedHooks.notify(
        error
          ? message(error)
          : "Dacă adresa aparține unui cont, vei primi instrucțiunile de recuperare.",
      );
      return true;
    }
    if (action === "account-change-password") {
      if (newPassword.length < 8) {
        suppliedHooks.notify(
          "Noua parolă trebuie să aibă cel puțin 8 caractere.",
        );
        return true;
      }
      const { error } = await client.auth.updateUser({ password: newPassword });
      if (!sameAccount(actionEpoch, actionUserId)) return true;
      if (error) suppliedHooks.notify(message(error));
      else {
        suppliedHooks.notify("Parola a fost schimbată.");
        if (session) await establish(session);
        else {
          phase = "signed-out";
          refresh();
        }
      }
      return true;
    }
    if (action === "account-retry" && session) {
      loadedUser = "";
      await establish(session);
      return true;
    }
    if (action === "account-logout") {
      const { error } = await client.auth.signOut();
      suppliedHooks.notify(
        error
          ? message(error)
          : "Ai ieșit din cont. Progresul local rămâne pe dispozitiv.",
      );
      return true;
    }
    if (action === "account-use-cloud" && choice?.cloud) {
      suppliedHooks.setGame(clone(choice.cloud));
      revision = choice.revision;
      choice = null;
      phase = "ready";
      suppliedHooks.notify("Ai continuat salvarea din cloud.");
      refresh();
      return true;
    }
    if (action === "account-upload-local" && choice?.local) {
      const selected = clone(choice.local);
      const expected = choice.revision;
      if (await write(selected, expected)) {
        choice = null;
        suppliedHooks.notify("Progresul local este acum salvat în cloud.");
      }
      refresh();
      return true;
    }
    if (action === "account-delete-request") {
      deleteConfirm = true;
      refresh();
      return true;
    }
    if (action === "account-delete-cancel") {
      deleteConfirm = false;
      refresh();
      return true;
    }
    if (action === "account-delete-confirm") {
      const { error } = await client.rpc("delete_game_account");
      if (!sameAccount(actionEpoch, actionUserId)) return true;
      if (error) suppliedHooks.notify(message(error));
      else {
        await client.auth.signOut();
        suppliedHooks.notify(
          "Contul și salvarea cloud au fost șterse. Progresul local nu a fost șters.",
        );
      }
      return true;
    }
    if (action === "account-guest") {
      suppliedHooks.notify(
        "Continui ca invitat. Progresul rămâne doar pe acest dispozitiv.",
      );
      return true;
    }
  } catch (error) {
    suppliedHooks.notify(message(error as { message: string }));
    return true;
  }
  return false;
}

export function renderAccount(): string {
  if (phase === "recovery")
    return `<section class="account-panel"><span class="account-kicker">Recuperare sigură</span><h3>Alege o parolă nouă</h3><label>Parolă nouă<input id="account-new-password" type="password" minlength="8" autocomplete="new-password"></label><button class="btn primary" data-action="account-change-password">Schimb parola</button></section>`;
  if (!session)
    return `<section class="account-panel"><span class="account-kicker">Cont opțional</span><h3>Joacă aici sau continuă pe alt dispozitiv</h3><p>Contul sincronizează numai salvarea jocului. Evaluările și pseudonimul nu sunt încărcate separat.</p><label>Adresă de e-mail<input id="account-email" type="email" autocomplete="email" inputmode="email"></label><label>Parolă<input id="account-password" type="password" minlength="8" autocomplete="current-password"></label><div class="account-actions"><button class="btn primary" data-action="account-signin">Intră în cont</button><button class="btn secondary" data-action="account-signup">Creează cont</button></div><button class="btn text-btn" data-action="account-reset">Am uitat parola</button><button class="btn text-btn" data-action="account-guest">Continui ca invitat</button></section>`;
  if (phase === "loading")
    return `<section class="account-panel" aria-busy="true"><h3>Verificăm salvarea…</h3><p>Progresul local nu este modificat în acest pas.</p></section>`;
  if ((phase === "choice" || phase === "conflict") && choice)
    return `<section class="account-panel"><span class="account-kicker">${phase === "conflict" ? "Conflict de salvare" : "Două salvări găsite"}</span><h3>Alege progresul pe care îl continui</h3><p>Nicio salvare nu este suprascrisă până nu alegi.</p><div class="save-choice">${choice.cloud ? `<button class="save-card" data-action="account-use-cloud"><strong>Salvarea din cloud</strong><span>${esc(choice.cloud.profile.nickname)} · ziua ${choice.cloud.day}</span><small>${choice.updatedAt ? `Actualizată ${esc(new Date(choice.updatedAt).toLocaleString("ro-RO"))}` : "Disponibilă online"}</small></button>` : '<div class="save-card is-empty"><strong>Cloud fără progres</strong><span>Nu există încă o salvare online.</span></div>'}<button class="save-card" data-action="account-upload-local" ${choice.local ? "" : "disabled"}><strong>Folosesc progresul local</strong><span>${choice.local ? `${esc(choice.local.profile.nickname)} · ziua ${choice.local.day}` : "Nicio salvare locală"}</span><small>Îl încarc explicit în cloud</small></button></div></section>`;
  return `<section class="account-panel"><span class="account-kicker">Sincronizare ${phase === "offline" ? "întreruptă" : "activă"}</span><h3>${esc(session.user.email ?? "Contul jocului")}</h3><p>${phase === "offline" ? "Jocul continuă local. Reîncearcă atunci când conexiunea revine." : "Salvarea aleasă se sincronizează după fiecare schimbare."}</p>${phase === "offline" ? '<button class="btn primary" data-action="account-retry">Reîncearcă sincronizarea</button>' : ""}<button class="btn secondary" data-action="account-logout">Ieși din cont</button>${deleteConfirm ? '<div class="account-danger"><strong>Ștergi definitiv contul și salvarea cloud?</strong><p>Progresul local de pe acest dispozitiv rămâne separat.</p><button class="btn danger" data-action="account-delete-confirm">Da, șterg definitiv</button><button class="btn text-btn" data-action="account-delete-cancel">Renunț</button></div>' : '<button class="btn text-btn danger-text" data-action="account-delete-request">Șterge contul și salvarea cloud</button>'}</section>`;
}
