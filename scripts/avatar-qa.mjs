import { chromium, webkit } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const baseURL = process.env.PV_AVATAR_QA_URL || 'http://127.0.0.1:4174';
const outputDir = resolve('outputs', 'avatar-qa');
const engines = { chromium, webkit };

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

await mkdir(outputDir, { recursive: true });

for (const [name, browserType] of Object.entries(engines)) {
  const browser = await browserType.launch();
  const page = await browser.newPage({ viewport: { width: 844, height: 280 } });
  const browserErrors = [];
  page.on('pageerror', error => browserErrors.push(`page: ${error.message}`));
  page.on('requestfailed', request => {
    const reason = request.failure()?.errorText;
    // A deliberate reload cancels Vite's lazy application chunks. Asset and
    // runtime failures still fail QA; navigation-cancelled requests do not.
    if (reason !== 'net::ERR_ABORTED') browserErrors.push(`request: ${request.url()} (${reason})`);
  });

  await page.goto(baseURL, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /Joacă fără cont/ }).click();
  await page.locator('.painted-creator').waitFor();

  const creator = await page.evaluate(() => {
    const form = document.querySelector('.creator-form');
    const nickname = document.querySelector('#nickname');
    const begin = document.querySelector('[data-action="begin"]');
    const grade = document.querySelector('#grade');
    const goal = document.querySelector('#goal');
    const preview = document.querySelector('.avatar-preview > .painted-avatar');
    const roster = [...document.querySelectorAll('.avatar-roster > button')];
    const box = element => element?.getBoundingClientRect().toJSON();
    return {
      grades: grade ? [...grade.options].map(option => option.value) : [],
      hasGoal: Boolean(goal),
      form: box(form),
      nickname: box(nickname),
      begin: box(begin),
      formClientHeight: form?.clientHeight || 0,
      formScrollHeight: form?.scrollHeight || 0,
      previewWorldDisplay: preview ? getComputedStyle(preview.querySelector('.painted-avatar__world')).display : '',
      previewCanvasDisplay: preview ? getComputedStyle(preview.querySelector('.painted-avatar__canvas')).display : '',
      roster: roster.map(button => {
        const avatar = button.querySelector('.painted-avatar');
        const avatarBox = box(avatar);
        return {
          button: box(button),
          avatar: avatarBox,
          worldDisplay: avatar ? getComputedStyle(avatar.querySelector('.painted-avatar__world')).display : '',
          canvasDisplay: avatar ? getComputedStyle(avatar.querySelector('.painted-avatar__canvas')).display : '',
        };
      }),
    };
  });

  assert(JSON.stringify(creator.grades) === JSON.stringify(['V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']), `${name}: lista claselor nu este V–XII`);
  assert(!creator.hasGoal, `${name}: câmpul #goal încă există`);
  assert(creator.nickname && creator.nickname.top >= 0, `${name}: pseudonimul pornește în afara ecranului`);
  assert(creator.form && creator.form.top >= 0 && creator.form.bottom <= 280, `${name}: formularul nu încape în viewport-ul scurt`);
  assert(creator.formScrollHeight > creator.formClientHeight, `${name}: formularul scurt nu are scroll intern`);
  assert(creator.previewWorldDisplay === 'none' && creator.previewCanvasDisplay !== 'none', `${name}: previzualizarea folosește greșit avatarul de lume`);
  assert(creator.roster.length === 6, `${name}: lista nu are șase avataruri`);
  for (const [index, item] of creator.roster.entries()) {
    assert(item.avatar && item.avatar.width > 20 && item.avatar.height > 20, `${name}: portretul ${index + 1} lipsește`);
    assert(item.avatar.width <= item.button.width + 1 && item.avatar.height <= item.button.height + 1, `${name}: portretul ${index + 1} depășește butonul`);
    assert(item.worldDisplay === 'none' && item.canvasDisplay !== 'none', `${name}: portretul ${index + 1} afișează SVG-ul de lume`);
  }

  await page.screenshot({ path: resolve(outputDir, `creator-short-top-${name}.png`) });
  await page.locator('[data-action="begin"]').scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: /Acesta sunt eu/ }).waitFor({ state: 'visible' });
  await page.screenshot({ path: resolve(outputDir, `creator-short-bottom-${name}.png`) });

  await page.setViewportSize({ width: 1200, height: 820 });
  // The app re-renders when the portrait media query changes. Let that event
  // settle before replacing the app with the isolated native-rendering sheet.
  await page.waitForTimeout(100);
  await page.evaluate(async () => {
    const { avatarMarkup } = await import('/src/avatars.ts');
    const app = document.querySelector('#app');
    app.style.display = 'none';
    const host = document.createElement('div');
    host.id = 'avatar-qa-root';
    document.body.append(host);
    const cards = Array.from({ length: 6 }, (_, style) => `
      <article class="avatar-qa-card">
        <div class="avatar-qa-figure">${avatarMarkup({ style, shirt: '#cd765d', accessory: 'headphones' })}</div>
        <strong>Personajul ${style + 1}</strong>
      </article>`).join('');
    host.innerHTML = `<main class="avatar-qa"><h1>Avataruri · coral + căști</h1><section>${cards}</section></main>`;
    const style = document.createElement('style');
    style.textContent = `
      body{background:#f6ead0}.avatar-qa{padding:24px 30px 30px}.avatar-qa h1{font-size:30px;margin:0 0 18px;color:#593f3a}
      .avatar-qa section{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.avatar-qa-card{min-width:0;margin:0;padding:12px 10px 10px;background:#fff9e9;border:1px solid #d9bda9;border-radius:18px;text-align:center}
      .avatar-qa-figure{height:310px;display:grid;place-items:end center;overflow:hidden}.avatar-qa-figure>.painted-avatar{width:auto;height:100%;aspect-ratio:2/3}.avatar-qa-card strong{display:block;margin-top:8px;font-size:14px;color:#593f3a}
    `;
    document.head.append(style);
  });
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(250);

  const contact = await page.evaluate(() => {
    const avatars = [...document.querySelectorAll('.avatar-qa-card .painted-avatar')];
    return avatars.map(avatar => ({
      colourImages: avatar.querySelectorAll('.painted-avatar__colour image').length,
      filters: avatar.querySelectorAll('.painted-avatar__colour feColorMatrix').length,
      uses: avatar.querySelectorAll('.painted-avatar__accessory use').length,
      worldDisplay: getComputedStyle(avatar.querySelector('.painted-avatar__world')).display,
      canvasDisplay: getComputedStyle(avatar.querySelector('.painted-avatar__canvas')).display,
      baseOpacity: getComputedStyle(avatar.querySelector('.painted-avatar__base')).opacity,
    }));
  });
  assert(contact.length === 6, `${name}: contact sheet incomplet`);
  for (const [index, item] of contact.entries()) {
    assert(item.colourImages === 1 && item.filters === 1, `${name}: stratul texturat coral lipsește la avatarul ${index + 1}`);
    assert(item.uses === 3, `${name}: resursa nativă <use> pentru căști lipsește la avatarul ${index + 1}`);
    assert(item.worldDisplay === 'none' && item.canvasDisplay !== 'none' && item.baseOpacity === '1', `${name}: straturile avatarului ${index + 1} sunt incorecte`);
  }
  await page.screenshot({ path: resolve(outputDir, `contact-sheet-${name}.png`), fullPage: true });
  assert(browserErrors.length === 0, `${name}: ${browserErrors.join('; ')}`);
  await browser.close();
  console.log(`${name}: creator scurt + 6 avataruri verificate`);
}

console.log(`Capturi: ${outputDir}`);
