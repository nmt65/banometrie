import { chromium } from "@playwright/test";
import { readFile, mkdir } from "node:fs/promises";
import path from "node:path";

const baseURL = process.env.PV_PREVIEW_URL || "http://127.0.0.1:4173";
const capture = process.env.PV_QA_SCREENSHOTS === "1";
const outputDir = path.resolve("outputs", "auth-email-qa");
const viewports = [
  { name: "portrait-390", width: 390, height: 844 },
  { name: "landscape-667", width: 667, height: 375 },
  { name: "desktop-1280", width: 1280, height: 650 },
];
const templateFiles = [
  "confirmation.html",
  "recovery.html",
  "invite.html",
  "email-change.html",
  "magic-link.html",
  "reauthentication.html",
  "password-changed.html",
  "email-changed.html",
];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function assertNoHorizontalOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    viewport: innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  assert(
    metrics.document <= metrics.viewport + 1 && metrics.body <= metrics.viewport + 1,
    `${label}: overflow orizontal ${JSON.stringify(metrics)}`,
  );
}

async function assertAccountPanel(page, label) {
  const dialog = page.getByRole("dialog");
  await dialog.waitFor({ state: "visible" });
  const metrics = await dialog.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const controls = [...element.querySelectorAll("button,input")].map((control) => {
      const rect = control.getBoundingClientRect();
      return {
        name: control.getAttribute("aria-label") || control.textContent?.trim() || control.id || control.tagName,
        width: rect.width,
        height: rect.height,
        left: rect.left,
        right: rect.right,
      };
    });
    return {
      left: box.left,
      right: box.right,
      width: box.width,
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
      controls,
    };
  });
  assert(metrics.left >= -1 && metrics.right <= (await page.evaluate(() => innerWidth)) + 1, `${label}: dialogul iese din viewport`);
  assert(metrics.scrollWidth <= metrics.clientWidth + 1, `${label}: dialogul are overflow orizontal`);
  const invalid = metrics.controls.filter((item) => item.width < 24 || item.height < 24 || item.left < metrics.left - 1 || item.right > metrics.right + 1);
  assert(invalid.length === 0, `${label}: control tăiat sau prea mic ${JSON.stringify(invalid)}`);
}

async function reviewTemplates(browser) {
  for (const file of templateFiles) {
    const source = await readFile(path.resolve("supabase", "email-templates", file), "utf8");
    const html = source
      .replaceAll("{{ .ConfirmationURL }}", "https://example.test/auth/confirm?token=test")
      .replaceAll("{{ .Token }}", "123456")
      .replaceAll("{{ .NewEmail }}", "nou@example.test")
      .replaceAll("{{ .OldEmail }}", "vechi@example.test")
      .replaceAll("{{ .Email }}", "elev@example.test");
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.setContent(html, { waitUntil: "load" });
    await assertNoHorizontalOverflow(page, `email ${file}`);
    assert((await page.locator("h1").innerText()).trim().length > 0, `email ${file}: titlu lipsă`);
    assert((await page.locator("body").innerText()).trim().length > 80, `email ${file}: conținut insuficient`);
    assert(!(await page.locator("body").innerText()).includes("{{"), `email ${file}: variabilă Supabase nerecunoscută`);
    if (capture) await page.screenshot({ path: path.join(outputDir, `email-${file}.png`), fullPage: true });
    await page.close();
  }
}

async function reviewPasswordRecovery(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(baseURL);
  await page.evaluate(async () => {
    const account = await import("/src/account.ts");
    let authListener;
    const render = () => {
      document.body.innerHTML = `<main><section role="dialog" aria-label="Cont">${account.renderAccount()}</section></main>`;
    };
    const client = {
      auth: {
        getSession: async () => ({ data: { session: null }, error: null }),
        onAuthStateChange: (callback) => {
          authListener = callback;
          return { data: { subscription: { unsubscribe() {} } } };
        },
        updateUser: async () => ({ data: {}, error: null }),
        signUp: async () => ({ data: { session: null }, error: null }),
        signInWithPassword: async () => ({ data: { session: null }, error: null }),
        resend: async () => ({ data: {}, error: null }),
        signOut: async () => ({ data: {}, error: null }),
        resetPasswordForEmail: async () => ({ data: {}, error: null }),
      },
      from: () => ({ select: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }),
      rpc: async () => ({ data: 1, error: null }),
    };
    const hooks = { getGame: () => null, setGame() {}, notify() {}, render, showAccount: render };
    account.initAccount(hooks, { client });
    authListener("PASSWORD_RECOVERY", { user: { id: "qa-user", email: "qa@example.test" } });
    render();
    window.__qaAccount = account;
    window.__qaHooks = hooks;
  });
  await page.getByText("Alege o parolă nouă", { exact: true }).waitFor();
  await assertAccountPanel(page, "recuperare parolă");
  await page.locator("#account-new-password").fill("ParolaNoua123!");
  await page.evaluate(async () => {
    const button = document.querySelector('[data-action="account-change-password"]');
    await window.__qaAccount.handleAccountAction("account-change-password", button, window.__qaHooks);
  });
  await page.getByText("Parola a fost schimbată", { exact: true }).waitFor();
  await assertAccountPanel(page, "succes parolă");
  await assertNoHorizontalOverflow(page, "recuperare și succes");
  if (capture) await page.screenshot({ path: path.join(outputDir, "account-recovery-success.png"), fullPage: true });
  await page.close();
}

async function reviewAccountFlows(browser) {
  for (const viewport of viewports) {
    const context = await browser.newContext({ viewport });
    await context.addInitScript(() => localStorage.setItem("pv-install-offer-dismissed", "1"));
    const page = await context.newPage();
    const requests = [];
    await page.route("**/auth/v1/**", async (route) => {
      const pathname = new URL(route.request().url()).pathname;
      requests.push(pathname);
      const user = { id: "qa-user", email: "qa@example.test", aud: "authenticated", identities: [{ identity_id: "qa", provider: "email" }] };
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(pathname.endsWith("/signup") ? { user, session: null } : {}) });
    });
    await page.goto(baseURL);
    await page.locator('.title-actions [data-action="account"]').click();
    await assertAccountPanel(page, `${viewport.name} autentificare`);

    await page.locator('[data-action="account-show-signup"]').click();
    await assertAccountPanel(page, `${viewport.name} creare cont`);
    await page.locator("#account-email").fill("qa@example.test");
    await page.locator("#account-password").fill("ParolaDeTest123!");
    await page.locator('[data-action="account-signup"]').click();
    await page.getByText("Verifică adresa de e-mail", { exact: true }).waitFor();
    await assertAccountPanel(page, `${viewport.name} confirmare`);
    await page.locator('[data-action="account-resend-confirmation"]').click();
    assert(requests.some((item) => item.endsWith("/resend")), `${viewport.name}: retrimiterea nu a apelat endpointul mock`);

    await page.locator('[data-action="account-show-signin"]').click();
    await page.locator('[data-action="account-show-reset"]').click();
    await assertAccountPanel(page, `${viewport.name} recuperare`);
    await page.locator("#account-email").fill("qa@example.test");
    await page.locator("#account-email").press("Enter");
    await page.getByText("Verifică mesajele primite", { exact: true }).waitFor();
    await assertAccountPanel(page, `${viewport.name} reset trimis`);
    await assertNoHorizontalOverflow(page, `${viewport.name} cont`);
    if (capture) await page.screenshot({ path: path.join(outputDir, `account-${viewport.name}.png`), fullPage: true });
    await context.close();
  }

  const page = await browser.newPage({ viewport: { width: viewports[0].width, height: viewports[0].height } });
  await page.goto(`${baseURL}/?error=access_denied&error_code=otp_expired&error_description=Email+link+expired`);
  await page.getByText("Linkul nu mai este valabil", { exact: true }).waitFor();
  assert(!new URL(page.url()).searchParams.has("error_code"), "link expirat: callbackul nu a fost curățat din URL");
  await assertAccountPanel(page, "link expirat");
  await page.close();
}

if (capture) await mkdir(outputDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  await reviewTemplates(browser);
  await reviewAccountFlows(browser);
  await reviewPasswordRecovery(browser);
  console.log(`PASS: ${templateFiles.length} șabloane, ${viewports.length} dimensiuni de cont și recuperarea parolei verificate fără e-mailuri reale.`);
} finally {
  await browser.close();
}
