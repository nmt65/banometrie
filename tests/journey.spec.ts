import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const dialog = (page: Page) => page.getByRole('dialog');

async function freshStart(page: Page, nickname = 'Licurici') {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: /Joacă|Începe aventura/ }).click();
  await page.getByLabel('Pseudonim').fill(nickname);
  await page.getByRole('button', { name: /Acesta sunt eu/ }).click();
  await expect(dialog(page)).toHaveAccessibleName('Bine ai venit!');
}

async function startWithBudget(page: Page, nickname = 'Licurici') {
  await freshStart(page, nickname);
  await dialog(page).getByRole('button', { name: 'Merg direct acasă', exact: true }).click();
  await expect(dialog(page)).toHaveAccessibleName('Casa');
  await dialog(page).getByRole('button', { name: /Primesc bugetul · 300 lei/ }).click();
  await expect(page.locator('.money-pill')).toContainText('300 lei');
}

async function closeDialog(page: Page) {
  const current = dialog(page);
  if (await current.isVisible().catch(() => false)) {
    await current.getByRole('button', { name: 'Închide', exact: true }).click();
  }
}

async function openMissions(page: Page) {
  await closeDialog(page);
  await page.locator('.android-quest').click();
  await expect(dialog(page)).toHaveAccessibleName('Planul de azi');
}

async function openMissionPlace(page: Page, place: 'school' | 'market') {
  await openMissions(page);
  await dialog(page).locator(`button.mission[data-place="${place}"]`).click();
}

async function openMapPlace(page: Page, place: 'home' | 'bank') {
  await closeDialog(page);
  await page.locator('.android-menu').click();
  await expect(dialog(page)).toHaveAccessibleName('Pauză de explorare');
  await dialog(page).locator('[data-action="map"]').click();
  await expect(dialog(page)).toHaveAccessibleName('Locurile din oraș');
  await dialog(page).locator(`[data-action="place"][data-place="${place}"]`).click();
}

async function completeSchool(page: Page, answerIndex = 0) {
  await openMissionPlace(page, 'school');
  const school = dialog(page);
  await expect(school).toHaveAccessibleName('Școala');
  await school.locator(`[data-action="answer"][data-kind="school"][data-index="${answerIndex}"]`).click();
  await school.getByRole('button', { name: /Am înțeles · închei misiunea/ }).click();
  await openMissions(page);
  await expect(dialog(page).getByText('Lecție încheiată')).toBeVisible();
}

async function buyFood(page: Page) {
  await openMissionPlace(page, 'market');
  const market = dialog(page);
  await expect(market).toHaveAccessibleName('Supermarketul');
  await market.locator('[data-action="food"][data-option="budget"]').click();
  await expect(market.getByRole('button', { name: 'Deja ai ales pentru azi', exact: true })).toBeDisabled();
  await closeDialog(page);
}

async function endDay(page: Page) {
  await openMissions(page);
  await dialog(page).locator('[data-action="end-day"]').click();
}

async function completeAssessment(page: Page, answers: number[]) {
  for (const answer of answers) {
    await dialog(page).locator(`[data-action="assessment-answer"][data-index="${answer}"]`).click({ force: true });
  }
}

test.beforeEach(async ({ page }) => {
  page.on('dialog', (nativeDialog) => nativeDialog.dismiss());
});

test('episodul de cinci zile păstrează progresul și separă evaluarea finală', async ({ page }) => {
  await freshStart(page);

  await dialog(page).getByRole('button', { name: 'Merg direct acasă', exact: true }).click();
  const home = dialog(page);
  await expect(home).toHaveAccessibleName('Casa');
  await home.getByRole('button', { name: /Primesc bugetul · 300 lei/ }).click();
  await expect(page.locator('.money-pill')).toContainText('300 lei');

  // Ziua 1: un răspuns greșit explicat tot permite finalizarea misiunii.
  await openMissionPlace(page, 'school');
  const firstSchool = dialog(page);
  await firstSchool.locator('[data-action="answer"][data-kind="school"][data-index="1"]').click();
  await expect(firstSchool.getByText('Hai să deslușim împreună.')).toBeVisible();
  await expect(firstSchool.getByText(/50 − 12 − 20 = 18 lei/)).toBeVisible();
  await firstSchool.getByRole('button', { name: /Am înțeles · închei misiunea/ }).click();
  await openMissions(page);
  await expect(dialog(page).getByText('Lecție încheiată')).toBeVisible();
  await buyFood(page);
  await endDay(page);

  await expect(dialog(page)).toHaveAccessibleName('Casa');
  await expect(page.getByText('Săpt. 1 · 2/5', { exact: true })).toBeVisible();
  await closeDialog(page);
  await expect(page.locator('.money-pill')).toContainText('273 lei');

  // Salvarea locală reface aceeași zi și același sold după refresh.
  await page.reload();
  await page.getByRole('button', { name: /Continuă aventura/ }).click();
  await expect(page.getByText('Săpt. 1 · 2/5', { exact: true })).toBeVisible();
  await expect(page.locator('.money-pill')).toContainText('273 lei');

  await completeSchool(page);
  await buyFood(page);
  await endDay(page);
  await expect(page.getByText('Săpt. 1 · 3/5', { exact: true })).toBeVisible();

  // Zilele 3 și 4 păstrează rutina, iar evenimentul neprevăzut apare vineri.
  await completeSchool(page);
  await buyFood(page);
  await endDay(page);
  await expect(page.getByText('Săpt. 1 · 4/5', { exact: true })).toBeVisible();

  await completeSchool(page);
  await buyFood(page);
  await endDay(page);
  await expect(page.getByText('Săpt. 1 · 5/5', { exact: true })).toBeVisible();

  await openMissions(page);
  await dialog(page).locator('button.mission.urgent[data-action="emergency"]').click();
  const emergency = dialog(page);
  await expect(emergency).toHaveAccessibleName('Un plan pentru neprevăzut');
  await emergency.getByRole('button', { name: /Îl repar acasă cu Mara · fără cost/ }).click();
  await expect(page.getByRole('status').last()).toContainText('Reparație fără cost');

  await completeSchool(page);
  await buyFood(page);
  await endDay(page);

  const summary = dialog(page);
  await expect(summary).toHaveAccessibleName('Povestea săptămânii');
  await expect(summary.getByRole('heading', { name: /Până Vineri.*Ai o poveste de spus/ })).toBeVisible();
  await expect(summary.getByText('Săptămâna 1 s-a încheiat. Ai acoperit hrana și ai făcut alegeri pentru tine.')).toBeVisible();
  await expect(summary.getByText('În portofel', { exact: true })).toBeVisible();
  await expect(summary.getByText('Reparație proprie a ghiozdanului', { exact: true })).toBeVisible();
  await page.screenshot({ path: 'test-results/demo-desktop-summary.png' });

  // Testul final nu schimbă banii și poate fi exportat fără pseudonim.
  const finalBalance = await page.locator('.money-pill strong').textContent();
  await summary.getByRole('button', { name: /test final/ }).click();
  await completeAssessment(page, [1, 0, 1, 0, 1]);
  await expect(dialog(page).getByText('5 din 5')).toBeVisible();
  await dialog(page).getByRole('button', { name: 'Înapoi la aventură', exact: true }).click();
  await expect(dialog(page)).toHaveAccessibleName('Mici pași, planuri mari');
  await expect(dialog(page).getByText('5/5')).toBeVisible();
  await expect(page.locator('.money-pill strong')).toHaveText(finalBalance ?? '');

  const downloadPromise = page.waitForEvent('download');
  await dialog(page).getByRole('button', { name: 'Exportă rezultatele fără pseudonim', exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('pana-vineri-rezultate.json');
  const downloadedPath = await download.path();
  expect(downloadedPath).not.toBeNull();
  const exported = JSON.parse(await readFile(downloadedPath!, 'utf8'));
  expect(exported.outcomes.knowledge).toEqual([
    expect.objectContaining({ phase: 'post', score: 5, total: 5 }),
  ]);
  expect(exported.outcomes.transfer).toEqual([]);
  expect(JSON.stringify(exported)).not.toContain('Licurici');
});

test('interfața încape la 390 px fără derulare orizontală', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  const expectNoHorizontalOverflow = async () => {
    await expect.poll(async () => {
      try {
        return await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
      } catch {
        return false;
      }
    },
    ).toBe(true);
  };

  await expectNoHorizontalOverflow();
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'test-results/demo-mobile-title.png' });
  await page.getByRole('button', { name: /Joacă|Începe aventura/ }).click();
  await expectNoHorizontalOverflow();
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'test-results/demo-mobile-creator.png' });
  await page.getByRole('button', { name: 'Personajul 4', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Personajul 4', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Original', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByLabel('Pseudonim').fill('Măr');
  await page.getByRole('button', { name: /Acesta sunt eu/ }).click();
  await expect(dialog(page)).toHaveAccessibleName('Bine ai venit!');
  await expectNoHorizontalOverflow();
  await dialog(page).getByRole('button', { name: 'Merg direct acasă', exact: true }).click();
  await dialog(page).getByRole('button', { name: /Primesc bugetul · 300 lei/ }).click();
  await closeDialog(page);
  await expectNoHorizontalOverflow();
  await page.screenshot({ path: 'test-results/demo-mobile-town.png' });
  await openMissionPlace(page, 'school');
  await expectNoHorizontalOverflow();
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'test-results/demo-mobile-school.png' });
});

test('depozitul persistă, se poate retrage anticipat și acordă dobânda doar la scadență', async ({ page }) => {
  await startWithBudget(page, 'Nucă');
  await closeDialog(page);
  await openMapPlace(page, 'bank');
  const bank = dialog(page);
  await expect(bank).toHaveAccessibleName('Banca virtuală');

  await bank.getByLabel('Suma depusă, în lei').fill('50');
  await bank.locator('[data-action="open-deposit"]').click();
  await expect(page.locator('.money-pill')).toContainText('250 lei');
  await expect(bank.getByText('50 lei puși deoparte')).toBeVisible();
  await expect(bank.getByText('Scadență: ziua 3')).toBeVisible();

  // Depozitul și soldul separat supraviețuiesc unei reîncărcări.
  await page.reload();
  await page.getByRole('button', { name: /Continuă aventura/ }).click();
  await expect(page.locator('.money-pill')).toContainText('250 lei');
  await openMapPlace(page, 'bank');
  await expect(dialog(page).getByText('50 lei puși deoparte')).toBeVisible();

  // Retragerea în ziua 1 întoarce numai principalul, apoi permite un depozit nou.
  await dialog(page).locator('[data-action="close-deposit"]').click();
  await expect(page.locator('.money-pill')).toContainText('300 lei');
  await expect(dialog(page).locator('[data-action="close-deposit"]')).toHaveCount(0);
  await dialog(page).getByLabel('Suma depusă, în lei').fill('50');
  await dialog(page).locator('[data-action="open-deposit"]').click();
  await expect(page.locator('.money-pill')).toContainText('250 lei');

  // Două zile complete duc depozitul la scadență.
  await completeSchool(page);
  await buyFood(page);
  await endDay(page);
  await completeSchool(page);
  await buyFood(page);
  await endDay(page);
  await expect(page.getByText('Săpt. 1 · 3/5', { exact: true })).toBeVisible();
  await closeDialog(page);
  await expect(page.locator('.money-pill')).toContainText('196 lei');

  await openMapPlace(page, 'bank');
  await expect(dialog(page).getByText('Depozitul a ajuns la scadență. Poți încasa suma și dobânda.')).toBeVisible();
  await expect(dialog(page).getByText('+0,5 lei', { exact: true })).toBeVisible();
  await dialog(page).locator('[data-action="close-deposit"]').click();
  await expect(page.locator('.money-pill')).toContainText('246,5 lei');
  await expect(dialog(page).locator('[data-action="close-deposit"]')).toHaveCount(0);
});

test('dialogurile păstrează focusul, Escape revine în joc și animațiile pot fi reduse', async ({ page }) => {
  await freshStart(page, 'Afină');
  const onboarding = dialog(page);
  await expect(onboarding.locator('#dialog-title')).toBeFocused();

  // Shift+Tab de la titlu ajunge la ultima acțiune, apoi Tab revine la primul control.
  await page.keyboard.press('Shift+Tab');
  await expect(onboarding.getByRole('button', { name: 'Merg direct acasă', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(onboarding.getByRole('button', { name: 'Închide', exact: true })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.locator('.android-menu')).toBeVisible();
  await page.locator('.android-menu').click();
  await dialog(page).locator('[data-action="settings"]').click();
  const settings = dialog(page);
  await expect(settings).toHaveAccessibleName('În ritmul tău');
  const reducedMotion = settings.getByLabel('Reducerea animațiilor');
  await reducedMotion.check();
  await expect(page.locator('body')).toHaveClass(/reduced-motion/);
  await reducedMotion.uncheck();
  await expect(page.locator('body')).not.toHaveClass(/reduced-motion/);

  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.locator('.android-game')).toBeVisible();
});

test('mini-jocul explică alegerile și acordă recompensa școlară o singură dată', async ({ page }) => {
  await startWithBudget(page, 'Frunză');
  await openMissionPlace(page, 'school');
  const school = dialog(page);
  await expect(school).toHaveAccessibleName('Școala');
  await school.locator('[data-action="sort-start"]').click();

  const game = dialog(page);
  await expect(game).toHaveAccessibleName('Nevoie sau dorință?');
  await expect(game.getByText('Masa pentru azi')).toBeVisible();

  // Un răspuns greșit primește explicație, fără penalizare sau blocare.
  await game.locator('[data-action="sort-answer"][data-choice="want"]').click();
  await expect(game.locator('.sort-feedback')).toContainText('masa de azi');
  await game.locator('[data-action="sort-next"]').click();

  await expect(game.getByText('Bilet la concert')).toBeVisible();
  await game.locator('[data-action="sort-answer"][data-choice="want"]').click();
  await expect(game.locator('.sort-feedback')).toContainText('nu ceva rău');
  await game.locator('[data-action="sort-next"]').click();

  await expect(game.getByText('Geacă pentru vreme rece')).toBeVisible();
  await game.locator('[data-action="sort-answer"][data-choice="need"]').click();
  await expect(game.locator('.sort-feedback')).toContainText('înlocuirea ei este o nevoie');
  await game.locator('[data-action="sort-next"]').click();

  await expect(game.getByText('Ai sortat toate situațiile')).toBeVisible();
  await expect(game.getByText(/2 din 3 contexte/)).toBeVisible();
  await game.locator('[data-action="sort-finish"]').click({ force: true });
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.locator('.money-pill')).toContainText('303 lei');
  await openMissions(page);
  await expect(dialog(page).getByText('Lecție încheiată')).toBeVisible();

  // Exersarea testului clasic după mini-joc nu acordă încă 3 lei în aceeași zi.
  await dialog(page).locator('button.mission[data-place="school"]').click();
  const practice = dialog(page);
  await practice.locator('[data-action="answer"][data-kind="school"][data-index="0"]').click();
  await practice.getByRole('button', { name: /Am înțeles · închei misiunea/ }).click();
  await expect(page.locator('.money-pill')).toContainText('303 lei');
  await expect(page.getByRole('status').last()).toContainText('deja finalizată azi');
});

test('lecția contextuală se deschide, oferă feedback și revine la activitate', async ({ page }) => {
  await startWithBudget(page, 'Rouă');
  await closeDialog(page);
  await openMapPlace(page, 'home');
  const home = dialog(page);
  await expect(home).toHaveAccessibleName('Casa');
  await expect(home.locator('.lesson-card')).toBeVisible();
  await home.locator('[data-action="lesson"][data-task="chore"]').click();

  const lesson = dialog(page);
  await expect(lesson).toHaveAccessibleName('O idee pentru viață');
  await expect(lesson.locator('.lesson-detail')).toBeVisible();
  await lesson.locator('[data-action="lesson-answer"][data-index="0"]').click();
  await expect(lesson.getByRole('status')).toBeVisible();
  await lesson.locator('[data-action="lesson-back"]').click();
  await expect(dialog(page)).toHaveAccessibleName('Casa');
  await expect(dialog(page).locator('.lesson-card')).toBeVisible();
});
