import { test, expect } from '@playwright/test';

test('account pages explain confirmation, resend and password recovery without sending real mail',async({page})=>{
  const requests:string[]=[];
  await page.route('**/auth/v1/**',async route=>{
    const path=new URL(route.request().url()).pathname;requests.push(path);
    const user={id:'6bdfe573-3638-45c5-8538-cadfdd4bff43',email:'demo@example.com',aud:'authenticated',identities:[{identity_id:'demo',provider:'email'}]};
    await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(path.endsWith('/signup')?{user,session:null}:{})});
  });
  await page.goto('/');await page.locator('.title-actions [data-action="account"]').click();
  await page.locator('[data-action="account-show-signup"]').click();
  await page.locator('#account-email').fill('demo@example.com');await page.locator('#account-password').fill('ParolaDeTest123!');
  await page.locator('[data-action="account-signup"]').click();await expect(page.getByRole('dialog')).toContainText('Verifică adresa de e-mail');
  await page.locator('[data-action="account-resend-confirmation"]').click();await expect.poll(()=>requests.some(path=>path.endsWith('/resend'))).toBe(true);
  await page.locator('[data-action="account-show-signin"]').click();await page.locator('[data-action="account-show-reset"]').click();
  await expect(page.getByRole('dialog')).toContainText('Recuperează parola');await page.locator('#account-email').fill('demo@example.com');
  await page.locator('#account-email').press('Enter');await expect(page.getByRole('dialog')).toContainText('Verifică mesajele primite');
  expect(requests.filter(path=>path.endsWith('/signup'))).toHaveLength(1);expect(requests.filter(path=>path.endsWith('/recover'))).toHaveLength(1);
});

test('expired email links open a recovery page and clear callback errors from the URL',async({page})=>{
  await page.goto('/?error=access_denied&error_code=otp_expired&error_description=Email+link+expired');
  await expect(page.getByRole('dialog')).toContainText('Linkul nu mai este valabil');
  await expect.poll(()=>new URL(page.url()).searchParams.has('error_code')).toBe(false);
  await page.locator('[data-action="account-show-reset"]').click();await expect(page.getByRole('dialog')).toContainText('Recuperează parola');
});

test('instalarea pe iPhone explică pașii Safari și păstrează jocul accesibil', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 280 });
  await page.addInitScript(() => Object.defineProperty(navigator, 'userAgent', { get: () => 'iPhone' }));
  await page.goto('/');
  await page.locator('[data-action="install"]').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toHaveAccessibleName('Instalează aplicația');
  await expect(dialog.locator('.install-guide')).toContainText('Adaugă pe ecranul principal');
  await expect(dialog.locator('.install-guide')).toContainText('Deschide ca aplicație web');
  await dialog.getByRole('button', { name: 'Continui în browser' }).click();
  await page.locator('[data-action="create"]').click();
  await expect(page.locator('#nickname')).toBeVisible();
  await expect(page.locator('#goal')).toHaveCount(0);
  await expect(page.locator('#grade option')).toHaveCount(8);
});

test('Chrome pe iPhone explică instalarea din Distribuie și oferă Safari ca alternativă', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.addInitScript(() => Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (iPhone) CriOS/150.0 Mobile Safari/604.1' }));
  await page.goto('/');
  await page.locator('[data-action="install"]').click();
  const guide = page.locator('.install-guide');
  await expect(guide).toContainText('Distribuie în Chrome');
  await guide.locator('summary').click();
  await expect(guide.getByRole('link', { name: 'Încearcă deschiderea în Safari' })).toHaveAttribute('href', 'x-safari-https://banometrie.howeconomicsworks.com/');
  await expect(guide.locator('input[readonly]')).toHaveValue('https://banometrie.howeconomicsworks.com/');
  expect(await guide.evaluate(el => el.scrollWidth > el.clientWidth + 1)).toBe(false);
});

test('butonul folosește oferta nativă de instalare când browserul o oferă', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true });
    Object.assign(event, { prompt: async () => { document.documentElement.dataset.installRequested = 'yes'; }, userChoice: Promise.resolve({ outcome: 'accepted' }) });
    window.dispatchEvent(event);
  });
  await page.locator('[data-action="install"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-install-requested', 'yes');
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
  await expect(page.locator('[data-action="install"]')).toHaveCount(0);
});

test('contul este opțional și formularul nu trimite date când câmpurile sunt goale', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  let authRequests = 0;
  await page.route('**/auth/v1/**', async route => {
    authRequests++;
    await route.fulfill({ status: 400, contentType: 'application/json', body: '{"message":"Test: no real emails"}' });
  });
  await page.goto('/');
  await page.locator('[data-action="account"]').first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.locator('#account-email')).toBeVisible();
  await dialog.locator('[data-action="account-signin"]').click();
  expect(authRequests).toBe(0);
  await expect(dialog.locator('#account-password')).toHaveAttribute('type', 'password');
  const overflow = await dialog.evaluate(el => el.scrollWidth > el.clientWidth + 1);
  expect(overflow).toBe(false);
  await dialog.getByRole('button', { name: 'Închide', exact: true }).click();
  await page.locator('[data-action="create"]').click();
  await expect(page.locator('#nickname')).toBeVisible();
});

test('oferta de instalare apare la prima deschidere pe iPhone și poate fi închisă',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.addInitScript(()=>Object.defineProperty(navigator,'userAgent',{get:()=> 'iPhone'}));
 await page.goto('/');await expect(page.locator('.install-welcome')).toBeVisible();
 await expect(page.locator('.install-welcome')).toContainText('Adaugă pe ecranul principal');
 await page.locator('[data-action="install-dismiss"]').click();await page.reload();await expect(page.locator('.install-welcome')).toHaveCount(0);
});
