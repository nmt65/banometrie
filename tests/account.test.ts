import { beforeEach, describe, expect, it, vi } from "vitest";
import { createGame, type GameState } from "../src/engine";
import {
  handleAccountAction,
  initAccount,
  queueCloudSave,
  renderAccount,
  type AccountClient,
} from "../src/account";

const game = (nickname: string): GameState =>
  createGame({
    nickname,
    grade: "V–VIII",
    goal: "reserve",
    style: 1,
    skin: "#f3c9a5",
    hair: "#5d3826",
    shirt: "#d96b5f",
    accessory: "none",
  });

function client(
  row: { payload: GameState; revision: number; updated_at: string } | null,
  rpcResult: unknown = 2,
) {
  let authCallback: ((event: string, session: any) => void) | undefined;
  const rpc = vi.fn().mockResolvedValue({ data: rpcResult, error: null });
  const value = {
    auth: {
      getSession: vi
        .fn()
        .mockResolvedValue({ data: { session: null }, error: null }),
      onAuthStateChange: vi.fn((callback) => {
        authCallback = callback;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      }),
      signUp: vi.fn(),
      signInWithPassword: vi.fn(),
      resend: vi.fn(),
      signOut: vi.fn(),
      resetPasswordForEmail: vi.fn(),
      updateUser: vi.fn(),
    },
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        maybeSingle: vi.fn().mockResolvedValue({ data: row, error: null }),
      })),
    })),
    rpc,
  } as unknown as AccountClient;
  return {
    value,
    rpc,
    signIn: () =>
      authCallback?.("SIGNED_IN", {
        user: { id: "u1", email: "elev@example.ro" },
      }),
  };
}

describe("cont și salvare cloud", () => {
  beforeEach(() => vi.useFakeTimers());

  it("nu suprascrie nimic când există simultan salvare locală și cloud", async () => {
    const local = game("Local");
    const cloud = game("Cloud");
    const mock = client({
      payload: cloud,
      revision: 4,
      updated_at: new Date().toISOString(),
    });
    const setGame = vi.fn();
    initAccount(
      { getGame: () => local, setGame, notify: vi.fn(), render: vi.fn() },
      { client: mock.value, debounceMs: 0 },
    );
    mock.signIn();
    await vi.runAllTimersAsync();
    expect(setGame).not.toHaveBeenCalled();
    expect(mock.rpc).not.toHaveBeenCalled();
    expect(renderAccount()).toContain("Alege progresul pe care îl continui");
    expect(renderAccount()).toContain('data-action="account-use-cloud"');
    expect(renderAccount()).toContain('data-action="account-upload-local"');
  });

  it("încarcă salvarea cloud numai după alegerea explicită", async () => {
    const local = game("Local");
    const cloud = game("Cloud");
    const mock = client({
      payload: cloud,
      revision: 3,
      updated_at: new Date().toISOString(),
    });
    const setGame = vi.fn();
    const hooks = {
      getGame: () => local,
      setGame,
      notify: vi.fn(),
      render: vi.fn(),
    };
    initAccount(hooks, { client: mock.value, debounceMs: 0 });
    mock.signIn();
    await vi.runAllTimersAsync();
    await handleAccountAction(
      "account-use-cloud",
      { dataset: {} } as HTMLElement,
      hooks,
    );
    expect(setGame).toHaveBeenCalledWith(
      expect.objectContaining({
        profile: expect.objectContaining({ nickname: "Cloud" }),
      }),
    );
    expect(mock.rpc).not.toHaveBeenCalled();
  });

  it("salvează serial cu revizia așteptată și oprește sincronizarea la conflict", async () => {
    const local = game("Local");
    const mock = client(null);
    const hooks = {
      getGame: () => null,
      setGame: vi.fn(),
      notify: vi.fn(),
      render: vi.fn(),
    };
    initAccount(hooks, { client: mock.value, debounceMs: 0 });
    mock.signIn();
    await vi.runAllTimersAsync();
    queueCloudSave(local);
    await vi.runAllTimersAsync();
    expect(mock.rpc).toHaveBeenCalledWith("save_game", {
      p_payload: local,
      p_expected_revision: 0,
    });

    mock.rpc.mockResolvedValueOnce({
      data: null,
      error: { code: "40001", message: "save conflict" },
    });
    queueCloudSave(game("Nou"));
    await vi.runAllTimersAsync();
    expect(renderAccount()).toContain("Conflict de salvare");
    expect(hooks.setGame).not.toHaveBeenCalled();
  });

  it("ignoră citirea cloud a unui utilizator după logout", async () => {
    let authCallback: ((event: string, session: any) => void) | undefined;
    let resolveRead!: (value: any) => void;
    const read = new Promise((resolve) => {
      resolveRead = resolve;
    });
    const value = {
      auth: {
        getSession: vi
          .fn()
          .mockResolvedValue({ data: { session: null }, error: null }),
        onAuthStateChange: vi.fn((callback) => {
          authCallback = callback;
          return { data: { subscription: { unsubscribe: vi.fn() } } };
        }),
        signOut: vi.fn(),
        signUp: vi.fn(),
        signInWithPassword: vi.fn(),
        resetPasswordForEmail: vi.fn(),
        updateUser: vi.fn(),
      },
      from: vi.fn(() => ({
        select: vi.fn(() => ({ maybeSingle: vi.fn(() => read) })),
      })),
      rpc: vi.fn(),
    } as unknown as AccountClient;
    const setGame = vi.fn();
    initAccount(
      { getGame: () => null, setGame, notify: vi.fn(), render: vi.fn() },
      { client: value, debounceMs: 0 },
    );
    authCallback?.("SIGNED_IN", {
      user: { id: "u1", email: "unu@example.ro" },
    });
    authCallback?.("SIGNED_OUT", null);
    resolveRead({
      data: {
        payload: game("Cloud vechi"),
        revision: 7,
        updated_at: new Date().toISOString(),
      },
      error: null,
    });
    await vi.runAllTimersAsync();
    expect(setGame).not.toHaveBeenCalled();
    expect(renderAccount()).toContain("Intră în cont");
  });

  it("nu încarcă salvarea pusă în coadă de utilizatorul anterior în contul următor", async () => {
    const mock = client(null);
    let callback: ((event: string, session: any) => void) | undefined;
    (mock.value.auth.onAuthStateChange as any).mockImplementation(
      (next: any) => {
        callback = next;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      },
    );
    initAccount(
      {
        getGame: () => null,
        setGame: vi.fn(),
        notify: vi.fn(),
        render: vi.fn(),
      },
      { client: mock.value, debounceMs: 50 },
    );
    callback?.("SIGNED_IN", { user: { id: "u1", email: "unu@example.ro" } });
    await vi.runAllTimersAsync();
    queueCloudSave(game("Al lui unu"));
    callback?.("SIGNED_OUT", null);
    callback?.("SIGNED_IN", { user: { id: "u2", email: "doi@example.ro" } });
    await vi.runAllTimersAsync();
    expect(mock.rpc).not.toHaveBeenCalled();
  });

  it("ignoră răspunsul unei scrieri începute de contul anterior", async () => {
    let callback: ((event: string, session: any) => void) | undefined;
    let resolveFirstWrite!: (value: any) => void;
    const firstWrite = new Promise((resolve) => {
      resolveFirstWrite = resolve;
    });
    const rpc = vi
      .fn()
      .mockImplementationOnce(() => firstWrite)
      .mockResolvedValue({ data: 1, error: null });
    const value = {
      auth: {
        getSession: vi
          .fn()
          .mockResolvedValue({ data: { session: null }, error: null }),
        onAuthStateChange: vi.fn((next) => {
          callback = next;
          return { data: { subscription: { unsubscribe: vi.fn() } } };
        }),
        signOut: vi.fn(),
        signUp: vi.fn(),
        signInWithPassword: vi.fn(),
        resetPasswordForEmail: vi.fn(),
        updateUser: vi.fn(),
      },
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
        })),
      })),
      rpc,
    } as unknown as AccountClient;
    initAccount(
      {
        getGame: () => null,
        setGame: vi.fn(),
        notify: vi.fn(),
        render: vi.fn(),
      },
      { client: value, debounceMs: 0 },
    );
    callback?.("SIGNED_IN", { user: { id: "u1" } });
    await vi.runAllTimersAsync();
    queueCloudSave(game("Unu"));
    await vi.advanceTimersByTimeAsync(0);
    expect(rpc).toHaveBeenCalledTimes(1);

    callback?.("SIGNED_OUT", null);
    callback?.("SIGNED_IN", { user: { id: "u2" } });
    await vi.runAllTimersAsync();
    resolveFirstWrite({ data: 9, error: null });
    await Promise.resolve();
    queueCloudSave(game("Doi"));
    await vi.runAllTimersAsync();
    expect(rpc).toHaveBeenLastCalledWith(
      "save_game",
      expect.objectContaining({
        p_expected_revision: 0,
        p_payload: expect.objectContaining({
          profile: expect.objectContaining({ nickname: "Doi" }),
        }),
      }),
    );
  });

  it("normalizează adresa, dar păstrează parola exact cum a fost introdusă", async () => {
    const mock = client(null);
    const signIn = mock.value.auth.signInWithPassword as ReturnType<
      typeof vi.fn
    >;
    signIn.mockResolvedValue({ data: { session: null }, error: null });
    const root = {
      querySelector: (selector: string) => ({
        value:
          selector === "#account-email"
            ? "  elev@example.ro  "
            : "  parola cu spații  ",
      }),
    };
    const target = { closest: () => root } as unknown as HTMLElement;
    initAccount(
      {
        getGame: () => null,
        setGame: vi.fn(),
        notify: vi.fn(),
        render: vi.fn(),
      },
      { client: mock.value },
    );
    await handleAccountAction("account-signin", target);
    expect(signIn).toHaveBeenCalledWith({
      email: "elev@example.ro",
      password: "  parola cu spații  ",
    });
  });

  it("arată pagini separate pentru creare cont și recuperarea parolei", async () => {
    const mock = client(null);
    const hooks = { getGame: () => null, setGame: vi.fn(), notify: vi.fn(), render: vi.fn() };
    initAccount(hooks, { client: mock.value });

    expect(renderAccount()).toContain('data-action="account-show-signup"');
    await handleAccountAction("account-show-signup", { closest: () => null } as unknown as HTMLElement, hooks);
    expect(renderAccount()).toContain("Creează contul opțional");
    expect(renderAccount()).toContain('data-action="account-signup"');

    await handleAccountAction("account-show-reset", { closest: () => null } as unknown as HTMLElement, hooks);
    expect(renderAccount()).toContain("Recuperează parola");
    expect(renderAccount()).toContain('data-action="account-send-reset"');
  });

  it("după creare oferă retrimiterea confirmării cu aceeași adresă", async () => {
    const mock = client(null);
    (mock.value.auth.signUp as ReturnType<typeof vi.fn>).mockResolvedValue({ data: { session: null }, error: null });
    (mock.value.auth.resend as ReturnType<typeof vi.fn>).mockResolvedValue({ data: {}, error: null });
    const notify = vi.fn();
    const hooks = { getGame: () => null, setGame: vi.fn(), notify, render: vi.fn() };
    initAccount(hooks, { client: mock.value });
    const root = { querySelector: (selector: string) => ({ value: selector === "#account-email" ? "elev@example.ro" : "parola-sigura" }) };
    const target = { closest: () => root } as unknown as HTMLElement;

    await handleAccountAction("account-signup", target, hooks);
    expect(renderAccount()).toContain("Verifică adresa de e-mail");
    expect(renderAccount()).toContain('data-action="account-resend-confirmation"');
    await handleAccountAction("account-resend-confirmation", { closest: () => null } as unknown as HTMLElement, hooks);

    expect(mock.value.auth.resend).toHaveBeenCalledWith({
      type: "signup",
      email: "elev@example.ro",
      options: { emailRedirectTo: "" },
    });
    expect(notify).toHaveBeenCalledWith("Dacă adresa poate fi confirmată, un mesaj nou este pe drum.");
  });

  it("afișează același rezultat sigur după orice cerere validă de resetare", async () => {
    const mock = client(null);
    (mock.value.auth.resetPasswordForEmail as ReturnType<typeof vi.fn>).mockResolvedValue({ data: {}, error: null });
    const hooks = { getGame: () => null, setGame: vi.fn(), notify: vi.fn(), render: vi.fn() };
    initAccount(hooks, { client: mock.value });
    const root = { querySelector: () => ({ value: "necunoscut@example.ro" }) };

    await handleAccountAction("account-send-reset", { closest: () => root } as unknown as HTMLElement, hooks);

    expect(renderAccount()).toContain("Verifică mesajele primite");
    expect(renderAccount()).toContain("Dacă există un cont pentru adresă");
    expect(renderAccount()).not.toContain("necunoscut@example.ro");
  });

  it("nu pretinde că resetarea a fost trimisă când serviciul de e-mail eșuează", async () => {
    const mock = client(null);
    (mock.value.auth.resetPasswordForEmail as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: {},
      error: { status: 500, code: "unexpected_failure", message: "Error sending recovery email" },
    });
    const notify = vi.fn();
    const hooks = { getGame: () => null, setGame: vi.fn(), notify, render: vi.fn() };
    initAccount(hooks, { client: mock.value });
    await handleAccountAction("account-show-reset", { closest: () => null } as unknown as HTMLElement, hooks);
    const root = { querySelector: () => ({ value: "elev@example.ro" }) };

    await handleAccountAction("account-send-reset", { closest: () => root } as unknown as HTMLElement, hooks);

    expect(renderAccount()).toContain("Recuperează parola");
    expect(renderAccount()).not.toContain("Verifică mesajele primite");
    expect(notify).toHaveBeenCalledWith("Mesajul nu a putut fi trimis acum. Încearcă din nou mai târziu.");
  });

  it("raportează limita de retrimitere fără a confirma existența adresei", async () => {
    const mock = client(null);
    (mock.value.auth.signUp as ReturnType<typeof vi.fn>).mockResolvedValue({ data: { session: null }, error: null });
    (mock.value.auth.resend as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: {},
      error: { status: 429, code: "over_email_send_rate_limit", message: "Email rate limit exceeded" },
    });
    const notify = vi.fn();
    const hooks = { getGame: () => null, setGame: vi.fn(), notify, render: vi.fn() };
    initAccount(hooks, { client: mock.value });
    const root = { querySelector: (selector: string) => ({ value: selector === "#account-email" ? "elev@example.ro" : "parola-sigura" }) };
    await handleAccountAction("account-signup", { closest: () => root } as unknown as HTMLElement, hooks);

    await handleAccountAction("account-resend-confirmation", { closest: () => null } as unknown as HTMLElement, hooks);

    expect(notify).toHaveBeenLastCalledWith("Ai cerut prea multe mesaje într-un timp scurt. Încearcă din nou mai târziu.");
    expect(notify).not.toHaveBeenCalledWith("Dacă adresa poate fi confirmată, un mesaj nou este pe drum.");
  });

  it("validează adresa și parola de creare înainte de apelul extern", async () => {
    const mock = client(null);
    const notify = vi.fn();
    const hooks = { getGame: () => null, setGame: vi.fn(), notify, render: vi.fn() };
    initAccount(hooks, { client: mock.value });
    const invalidEmail = { querySelector: (selector: string) => ({ value: selector === "#account-email" ? "nu-e-email" : "parola-sigura" }) };
    await handleAccountAction("account-signup", { closest: () => invalidEmail } as unknown as HTMLElement, hooks);
    expect(mock.value.auth.signUp).not.toHaveBeenCalled();
    expect(notify).toHaveBeenLastCalledWith("Introdu o adresă de e-mail validă.");

    const shortPassword = { querySelector: (selector: string) => ({ value: selector === "#account-email" ? "elev@example.ro" : "scurta" }) };
    await handleAccountAction("account-signup", { closest: () => shortPassword } as unknown as HTMLElement, hooks);
    expect(mock.value.auth.signUp).not.toHaveBeenCalled();
    expect(notify).toHaveBeenLastCalledWith("Parola trebuie să aibă cel puțin 8 caractere.");
  });

  it("deschide contul și explică un link de recuperare expirat", () => {
    vi.stubGlobal("location", {
      hash: "#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired",
      search: "",
      origin: "https://joc.example",
      pathname: "/",
    });
    const replaceState = vi.fn();
    vi.stubGlobal("history", { state: null, replaceState });
    const mock = client(null);
    const showAccount = vi.fn();
    initAccount(
      { getGame: () => null, setGame: vi.fn(), notify: vi.fn(), render: vi.fn(), showAccount },
      { client: mock.value },
    );

    expect(showAccount).toHaveBeenCalledOnce();
    expect(renderAccount()).toContain("Linkul nu mai este valabil");
    expect(renderAccount()).toContain('data-action="account-show-reset"');
    expect(replaceState).toHaveBeenCalledWith(null, "", "/");
    vi.unstubAllGlobals();
  });

  it("reîncarcă revizia cloud după schimbarea parolei din recuperare", async () => {
    const mock = client(null);
    let callback: ((event: string, session: any) => void) | undefined;
    (mock.value.auth.onAuthStateChange as any).mockImplementation(
      (next: any) => {
        callback = next;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      },
    );
    (mock.value.auth.updateUser as ReturnType<typeof vi.fn>).mockResolvedValue({
      data: {},
      error: null,
    });
    initAccount(
      {
        getGame: () => null,
        setGame: vi.fn(),
        notify: vi.fn(),
        render: vi.fn(),
      },
      { client: mock.value },
    );
    callback?.("PASSWORD_RECOVERY", {
      user: { id: "u1", email: "elev@example.ro" },
    });
    expect(renderAccount()).toContain("Alege o parolă nouă");
    const root = {
      querySelector: (selector: string) => ({
        value: selector === "#account-new-password" ? "parola-nouă" : "",
      }),
    };
    await handleAccountAction("account-change-password", {
      closest: () => root,
    } as unknown as HTMLElement);
    expect(mock.value.from).toHaveBeenCalledWith("game_saves");
    expect(renderAccount()).toContain("Parola a fost schimbată");
    expect(renderAccount()).toContain('data-action="account-success-close"');
  });

  it("nu deloghează contul nou când ștergerea contului vechi răspunde târziu", async () => {
    const mock = client(null);
    let callback: ((event: string, session: any) => void) | undefined;
    let resolveDelete!: (value: any) => void;
    const deletion = new Promise((resolve) => {
      resolveDelete = resolve;
    });
    (mock.value.auth.onAuthStateChange as any).mockImplementation(
      (next: any) => {
        callback = next;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      },
    );
    mock.rpc.mockImplementationOnce(() => deletion);
    initAccount(
      {
        getGame: () => null,
        setGame: vi.fn(),
        notify: vi.fn(),
        render: vi.fn(),
      },
      { client: mock.value },
    );
    callback?.("SIGNED_IN", { user: { id: "u1" } });
    await vi.runAllTimersAsync();
    const pending = handleAccountAction("account-delete-confirm", {
      closest: () => null,
    } as unknown as HTMLElement);
    callback?.("SIGNED_OUT", null);
    callback?.("SIGNED_IN", { user: { id: "u2" } });
    await vi.runAllTimersAsync();
    resolveDelete({ data: null, error: null });
    await pending;
    expect(mock.value.auth.signOut).not.toHaveBeenCalled();
    expect(renderAccount()).toContain("Sincronizare activă");
  });
});
