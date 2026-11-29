import { test, expect } from '@playwright/test';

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
