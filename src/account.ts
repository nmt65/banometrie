import './account.css';
import { createClient } from "@supabase/supabase-js";
import { validateSave, type GameState } from "./engine";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabase-config";

export type AccountHooks = {
  getGame(): GameState | null;
  setGame(game: GameState): void;
  notify(message: string): void;
  render(): void;
  showAccount?(): void;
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
    resend(credentials: {
      type: "signup";
      email: string;
      options: { emailRedirectTo: string };
    }): Result;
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
  | "recovery"
  | "sign-up"
  | "signup-sent"
  | "forgot-password"
  | "reset-sent"
  | "success"
  | "link-expired";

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
let lastEmail = "";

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
const callbackError = () => {
  if (typeof location === "undefined") return "";
  const hash = new URLSearchParams(location.hash.replace(/^#/, ""));
  const query = new URLSearchParams(location.search);
  return (
    hash.get("error_code") ||
    query.get("error_code") ||
    hash.get("error") ||
    query.get("error") ||
    (/(expired|invalid)/i.test(hash.get("error_description") ?? "")
      ? "invalid_link"
      : "")
  );
};
const scrubCallbackUrl = () => {
  if (typeof location === "undefined" || typeof history === "undefined") return;
  const query = new URLSearchParams(location.search);
  for (const key of ["code", "error", "error_code", "error_description"])
    query.delete(key);
  const suffix = query.toString();
  history.replaceState(
    history.state ?? null,
    "",
    `${location.pathname}${suffix ? `?${suffix}` : ""}`,
  );
};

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

const validEmail = (value: string) =>
  value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const enumerationSafe = (error: { code?: string; message: string }) =>
  /^(user_not_found|email_not_found)$/.test(error.code ?? "") ||
  (/user|email|address/i.test(error.message) &&
    /not found|does not exist|isn't registered|not registered/i.test(
      error.message,
    ));
const emailDeliveryMessage = (error: { code?: string; message: string }) =>
  /rate|too many|over_email_send_rate_limit/i.test(
    `${error.code ?? ""} ${error.message}`,
  )
    ? "Ai cerut prea multe mesaje într-un timp scurt. Încearcă din nou mai târziu."
    : "Mesajul nu a putut fi trimis acum. Încearcă din nou mai târziu.";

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
  lastEmail = "";
  const instanceEpoch = authEpoch;
  const listener = client.auth.onAuthStateChange((event, nextSession) => {
    if (event === "PASSWORD_RECOVERY") {
      session = nextSession;
      phase = "recovery";
      scrubCallbackUrl();
      nextHooks.showAccount?.();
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
  if (callbackError()) {
    phase = "link-expired";
    scrubCallbackUrl();
    nextHooks.showAccount?.();
    refresh();
  }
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
    if (action === "account-show-signup") {
      phase = "sign-up";
      refresh();
      return true;
    }
    if (action === "account-show-signin") {
      phase = "signed-out";
      refresh();
      return true;
    }
    if (action === "account-show-reset") {
      phase = "forgot-password";
      refresh();
      return true;
    }
    if (action === "account-signup" || action === "account-signin") {
      if (!email || !password) {
        suppliedHooks.notify("Completează adresa și parola.");
        return true;
      }
      if (!validEmail(email)) {
        suppliedHooks.notify("Introdu o adresă de e-mail validă.");
        return true;
      }
      if (action === "account-signup" && password.length < 8) {
        suppliedHooks.notify("Parola trebuie să aibă cel puțin 8 caractere.");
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
      if (result.error) {
        if (
          action === "account-signup" &&
          /already registered|already exists/i.test(result.error.message)
        ) {
          lastEmail = email;
          phase = "signup-sent";
          refresh();
        } else if (
          action === "account-signin" &&
          /email not confirmed/i.test(result.error.message)
        ) {
          lastEmail = email;
          phase = "signup-sent";
          suppliedHooks.notify("Adresa trebuie confirmată înainte de autentificare.");
          refresh();
        } else suppliedHooks.notify(message(result.error));
      } else if (action === "account-signup" && !result.data.session) {
        lastEmail = email;
        phase = "signup-sent";
        refresh();
      }
      return true;
    }
    if (action === "account-send-reset") {
      if (!email) {
        suppliedHooks.notify("Introdu adresa contului.");
        return true;
      }
      if (!validEmail(email)) {
        suppliedHooks.notify("Introdu o adresă de e-mail validă.");
        return true;
      }
      const { error } = await client.auth.resetPasswordForEmail(email, {
        redirectTo: redirectUrl(),
      });
      if (!error || enumerationSafe(error)) {
        phase = "reset-sent";
        refresh();
      } else suppliedHooks.notify(emailDeliveryMessage(error));
      return true;
    }
    if (action === "account-resend-confirmation") {
      if (!lastEmail) {
        phase = "sign-up";
        refresh();
        return true;
      }
      const { error } = await client.auth.resend({
        type: "signup",
        email: lastEmail,
        options: { emailRedirectTo: redirectUrl() },
      });
      suppliedHooks.notify(
        !error || enumerationSafe(error)
          ? "Dacă adresa poate fi confirmată, un mesaj nou este pe drum."
          : emailDeliveryMessage(error),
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
        if (session) await establish(session);
        phase = "success";
        refresh();
      }
      return true;
    }
    if (action === "account-success-close") {
      phase = session ? "ready" : "signed-out";
      refresh();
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
    return `<form class="account-panel account-flow" data-account-form novalidate><span class="account-kicker">Recuperare sigură</span><div class="account-status-icon" aria-hidden="true">↻</div><h3>Alege o parolă nouă</h3><p>Folosește cel puțin 8 caractere și o parolă pe care nu o reutilizezi în altă parte.</p><label>Parolă nouă<input id="account-new-password" type="password" minlength="8" autocomplete="new-password"></label><button type="submit" class="btn primary" data-action="account-change-password">Salvez parola nouă</button></form>`;
  if (phase === "link-expired")
    return `<section class="account-panel account-flow account-status"><span class="account-kicker">Recuperare întreruptă</span><div class="account-status-icon is-warning" aria-hidden="true">!</div><h3>Linkul nu mai este valabil</h3><p>Linkurile de securitate expiră și pot fi folosite o singură dată. Cere unul nou pentru a continua în siguranță.</p><button class="btn primary" data-action="account-show-reset">Cer un link nou</button><button class="btn text-btn" data-action="account-show-signin">Înapoi la autentificare</button></section>`;
  if (phase === "success")
    return `<section class="account-panel account-flow account-status"><span class="account-kicker">Actualizare reușită</span><div class="account-status-icon is-success" aria-hidden="true">✓</div><h3>Parola a fost schimbată</h3><p>Poți continua aventura. Salvarea locală a rămas pe dispozitiv, iar sincronizarea contului poate continua.</p><button class="btn primary" data-action="account-success-close">Continuă la cont</button></section>`;
  if (phase === "signup-sent")
    return `<section class="account-panel account-flow account-status"><span class="account-kicker">Un pas de siguranță</span><div class="account-status-icon" aria-hidden="true">✉</div><h3>Verifică adresa de e-mail</h3><p>Dacă adresa poate fi folosită pentru acest cont, vei primi un mesaj de confirmare. Deschide linkul pe același dispozitiv sau revino apoi în joc.</p><p class="account-fine">Nu ai primit mesajul? Verifică și folderul Spam înainte de retrimitere.</p><button class="btn primary" data-action="account-resend-confirmation">Retrimite confirmarea</button><button class="btn text-btn" data-action="account-show-signin">Înapoi la autentificare</button></section>`;
  if (phase === "reset-sent")
    return `<section class="account-panel account-flow account-status"><span class="account-kicker">Cerere înregistrată</span><div class="account-status-icon" aria-hidden="true">✉</div><h3>Verifică mesajele primite</h3><p>Dacă există un cont pentru adresă, vei primi un link pentru alegerea unei parole noi. Mesajul poate ajunge în câteva minute.</p><p class="account-fine">Din motive de confidențialitate, nu confirmăm dacă o adresă este sau nu înregistrată.</p><button class="btn secondary" data-action="account-show-reset">Trimit din nou</button><button class="btn text-btn" data-action="account-show-signin">Înapoi la autentificare</button></section>`;
  if (phase === "forgot-password")
    return `<form class="account-panel account-flow" data-account-form novalidate><span class="account-kicker">Acces la cont</span><h3>Recuperează parola</h3><p>Introdu adresa contului. Dacă este înregistrată, vei primi un link de unică folosință.</p><label>Adresă de e-mail<input id="account-email" type="email" autocomplete="email" inputmode="email"></label><button type="submit" class="btn primary" data-action="account-send-reset">Trimite linkul de recuperare</button><button type="button" class="btn text-btn" data-action="account-show-signin">Înapoi la autentificare</button></form>`;
  if (phase === "sign-up")
    return `<form class="account-panel account-flow" data-account-form novalidate><span class="account-kicker">Cont opțional</span><h3>Creează contul opțional</h3><p>Contul te ajută să continui pe alt dispozitiv. Jocul rămâne disponibil și fără cont.</p><label>Adresă de e-mail<input id="account-email" type="email" autocomplete="email" inputmode="email"></label><label>Parolă<input id="account-password" type="password" minlength="8" autocomplete="new-password"></label><button type="submit" class="btn primary" data-action="account-signup">Creează contul</button><p class="account-fine">Vei confirma adresa printr-un mesaj de securitate. Nu trimitem reclame.</p><button type="button" class="btn text-btn" data-action="account-show-signin">Am deja cont</button></form>`;
  if (!session)
    return `<form class="account-panel" data-account-form novalidate><span class="account-kicker">Cont opțional</span><h3>Joacă aici sau continuă pe alt dispozitiv</h3><p>Contul sincronizează numai salvarea jocului. Evaluările rămân pe dispozitiv.</p><label>Adresă de e-mail<input id="account-email" type="email" autocomplete="email" inputmode="email"></label><label>Parolă<input id="account-password" type="password" minlength="8" autocomplete="current-password"></label><button type="submit" class="btn primary" data-action="account-signin">Intră în cont</button><div class="account-secondary-actions"><button type="button" class="btn secondary" data-action="account-show-signup">Creează cont</button><button type="button" class="btn text-btn" data-action="account-show-reset">Am uitat parola</button></div><button type="button" class="btn text-btn" data-action="account-guest">Continui ca invitat</button></form>`;
  if (phase === "loading")
    return `<section class="account-panel" aria-busy="true"><h3>Verificăm salvarea…</h3><p>Progresul local nu este modificat în acest pas.</p></section>`;
  if ((phase === "choice" || phase === "conflict") && choice)
    return `<section class="account-panel"><span class="account-kicker">${phase === "conflict" ? "Conflict de salvare" : "Două salvări găsite"}</span><h3>Alege progresul pe care îl continui</h3><p>Nicio salvare nu este suprascrisă până nu alegi.</p><div class="save-choice">${choice.cloud ? `<button class="save-card" data-action="account-use-cloud"><strong>Salvarea din cloud</strong><span>${esc(choice.cloud.profile.nickname)} · ziua ${choice.cloud.day}</span><small>${choice.updatedAt ? `Actualizată ${esc(new Date(choice.updatedAt).toLocaleString("ro-RO"))}` : "Disponibilă online"}</small></button>` : '<div class="save-card is-empty"><strong>Cloud fără progres</strong><span>Nu există încă o salvare online.</span></div>'}<button class="save-card" data-action="account-upload-local" ${choice.local ? "" : "disabled"}><strong>Folosesc progresul local</strong><span>${choice.local ? `${esc(choice.local.profile.nickname)} · ziua ${choice.local.day}` : "Nicio salvare locală"}</span><small>Îl încarc explicit în cloud</small></button></div></section>`;
  return `<section class="account-panel"><span class="account-kicker">Sincronizare ${phase === "offline" ? "întreruptă" : "activă"}</span><h3>${esc(session.user.email ?? "Contul jocului")}</h3><p>${phase === "offline" ? "Jocul continuă local. Reîncearcă atunci când conexiunea revine." : "Salvarea aleasă se sincronizează după fiecare schimbare."}</p>${phase === "offline" ? '<button class="btn primary" data-action="account-retry">Reîncearcă sincronizarea</button>' : ""}<button class="btn secondary" data-action="account-logout">Ieși din cont</button>${deleteConfirm ? '<div class="account-danger"><strong>Ștergi definitiv contul și salvarea cloud?</strong><p>Progresul local de pe acest dispozitiv rămâne separat.</p><button class="btn danger" data-action="account-delete-confirm">Da, șterg definitiv</button><button class="btn text-btn" data-action="account-delete-cancel">Renunț</button></div>' : '<button class="btn text-btn danger-text" data-action="account-delete-request">Șterge contul și salvarea cloud</button>'}</section>`;
}
