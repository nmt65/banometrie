import { expect, test, type Page } from '@playwright/test';
import { getQuestion } from '../src/content';
import {quoteRide} from '../src/transport';

const dialog = (page: Page) => page.getByRole('dialog');

async function expectMoneyAfterRides(page: Page, originalLei: number) {
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('pana-vineri-v1')!));
  let transport = 0;
  for (const ride of state.rides) { expect(ride.price).toBe(quoteRide(ride.from,ride.to,ride.provider)); transport += ride.price; }
  const expected = Math.round(originalLei * 100) - transport;
  expect(state.balance).toBe(expected);
  await expect(page.locator('.money-pill strong')).toHaveText(new Intl.NumberFormat('ro-RO',{maximumFractionDigits:2}).format(expected/100)+' lei');
}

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
  await dialog(page).locator('[data-action="challenge"][data-challenge="budget"]').click();
  await expect(dialog(page)).toHaveAccessibleName(/Bugetul meu|Fondul de rezervă|Depozitul meu|Un ajutor acasă|Provocarea de azi|Hrana de azi|Provocarea ta/);
  await dialog(page).getByRole('button', { name: /Primesc bugetul · 300 lei/ }).click();
  await expectMoneyAfterRides(page, 300);
}

async function closeDialog(page: Page) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const current = dialog(page);
    if (!(await current.isVisible().catch(() => false))) break;
    await current.getByRole('button', { name: 'Închide', exact: true }).click();
  }
}

async function confirmBoltIfOffered(page: Page) {
  const current = dialog(page);
  if (!(await current.locator('[data-action="ride-confirm"]').first().isVisible().catch(() => false))) return;
  await current.locator('[data-action="ride-confirm"][data-provider="bolt"]').click();
  await expect(page.locator('.ride-car[data-active="true"]')).toBeVisible();
  await expect(page.locator('.ride-car[data-phase="driving"]')).toBeVisible({timeout:11000});
  await expect(page.locator('.painted-hero')).toBeHidden();
  await expect(dialog(page)).toBeVisible({ timeout: 12_000 });
}

async function openMissions(page: Page) {
  await closeDialog(page);
  await page.locator('.android-quest').click();
  await expect(dialog(page)).toHaveAccessibleName('Planul de azi');
}

async function openMissionPlace(page: Page, place: 'school' | 'market') {
  await openMissions(page);
  await dialog(page).locator(`button.mission[data-place="${place}"]`).click();
  await confirmBoltIfOffered(page);
  await dialog(page).locator(
    `[data-action="challenge"][data-challenge="${place === 'school' ? 'school' : 'meal'}"]`,
  ).click();
}

async function openMapPlace(page: Page, place: 'home' | 'bank') {
  await closeDialog(page);
  await page.locator(`.building-entry[data-place="${place}"]`).click();
  await expect(dialog(page)).toBeVisible({timeout:15_000});
  await confirmBoltIfOffered(page);
}

async function openChallenge(page: Page, challenge: string) {
  await dialog(page).locator(`[data-action="challenge"][data-challenge="${challenge}"]`).click();
  await expect(dialog(page)).toHaveAccessibleName(/Bugetul meu|Fondul de rezervă|Depozitul meu|Un ajutor acasă|Provocarea de azi|Hrana de azi|Provocarea ta/);
}

async function schoolAnswerIndex(page: Page, correct: boolean) {
  const { state, seed } = await page.evaluate(() => ({
    state: JSON.parse(localStorage.getItem('pana-vineri-v1')!),
    seed: localStorage.getItem('pv-question-seed')!,
  }));
  const subject = (await dialog(page).locator('.quiz-kicker').textContent())!.split(' · ')[0];
  const question = getQuestion(((state.day - 1) % 5) + 1, subject, state.profile.grade, `${seed}:${state.day}`);
  return correct ? question.correct : (question.correct + 1) % question.options.length;
}

async function completeSchool(page: Page, answerIndex?: number) {
  await openMissionPlace(page, 'school');
  const school = dialog(page);
  await expect(school).toHaveAccessibleName('Provocarea de azi');
  const index = answerIndex ?? await schoolAnswerIndex(page, false);
  await school.locator(`[data-action="answer"][data-kind="school"][data-index="${index}"]`).click();
  await school.getByRole('button', { name: /Am înțeles · închei misiunea/ }).click();
  await openMissions(page);
  await expect(dialog(page).getByText('Misiunea este încheiată')).toBeVisible();
}

async function buyFood(page: Page) {
  await openMissionPlace(page, 'market');
  const market = dialog(page);
  await expect(market).toHaveAccessibleName('Hrana de azi');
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

test('nota bună aduce o singură recompensă de la părinți și rămâne salvată', async ({ page }) => {
  await startWithBudget(page);
  await openMissionPlace(page, 'school');
  const selectedSubject = (await dialog(page).locator('.quiz-kicker').textContent())!.split(' · ')[0];
  const correctIndex = await schoolAnswerIndex(page, true);
  await dialog(page).locator(`[data-action="answer"][data-index="${correctIndex}"]`).click();
  await expect(dialog(page).locator('.school-grade-feedback')).toContainText('10/10');
  await expect(dialog(page).locator('.school-grade-feedback')).toContainText('+5 lei de la părinți');
  await dialog(page).locator('[data-action="complete-quiz"]').click();
  await expectMoneyAfterRides(page, 308);
  await openMissionPlace(page, 'school');
  await dialog(page).locator(`[data-action="answer"][data-index="${correctIndex}"]`).click();
  await dialog(page).locator('[data-action="complete-quiz"]').click();
  await expectMoneyAfterRides(page, 308);
  await page.reload();
  await page.locator('[data-action="continue"]').click();
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('pana-vineri-v1')!));
  expect(state.schoolGrades).toEqual([{ day: 1, grade: 10, subject: selectedSubject }]);
  expect(state.history.filter((entry: { label: string }) => entry.label.startsWith('Recompensă părinți'))).toHaveLength(1);
  await openMapPlace(page, 'home');
  await expect(dialog(page).locator('.parent-grade-note')).toContainText('5 lei');
  await openMissions(page);
  await dialog(page).locator('button.mission[data-place="school"]').click();
  await confirmBoltIfOffered(page);
  await dialog(page).locator('[data-challenge="catalog"]').click();
  await expect(dialog(page)).toHaveAccessibleName('Catalogul meu');
  await expect(dialog(page).locator('.catalog-summary>div').last()).toContainText('5 lei');
  await expect(dialog(page).locator('.catalog-week tbody tr')).toHaveCount(1);
  await expect(dialog(page).locator('.catalog-week tbody tr')).toContainText('10/10');
  await expect(dialog(page).locator('.catalog-week tbody tr')).toContainText(selectedSubject);
  await expect(dialog(page).locator('.catalog-subjects tbody tr').filter({ hasText: selectedSubject }).locator('td').last()).toHaveText('10,00');
  await dialog(page).getByRole('button', { name: 'Înapoi la școală' }).click();
  await expect(dialog(page)).toHaveAccessibleName('Școala');
  await expectMoneyAfterRides(page, 308);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveAccessibleName('Pauză de explorare');
  await dialog(page).locator('[data-action="menu"]').click();
  await expect(page.locator('[data-action="continue"]')).toBeVisible();
  await page.locator('[data-action="continue"]').click();
  await expectMoneyAfterRides(page, 308);
});

test('cursa se taxează numai după confirmare, blochează comenzile și ajunge la destinație', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.addInitScript(() => {
    const original = window.setInterval.bind(window);
    window.setInterval = (handler: TimerHandler, delay?: number, ...args: unknown[]) =>
      original(handler, delay === 45000 ? 1000 : delay, ...args);
  });
  await startWithBudget(page);
  await closeDialog(page);
  await expect(page.locator('.ride-car[data-phase="parked"]')).toBeVisible();
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem('pana-vineri-v1')!).balance as number);
  await page.locator('.building-entry[data-place="bank"]').click();
  const offer = dialog(page);
  await expect(offer).toHaveAccessibleName('Compară cursa');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('pana-vineri-v1')!).balance)).toBe(before);
  const bolt = offer.locator('[data-action="ride-confirm"][data-provider="bolt"]');
  const quotedLei = Number(((await bolt.locator('b').textContent()) ?? '').replace(',', '.').match(/[\d.]+/)?.[0]);
  await bolt.click();
  await expect(page.locator('.ride-car[data-active="true"]')).toBeVisible();
  await expect(page.locator('.ride-car')).toHaveAttribute('data-phase','pickup');
  await expect(page.locator('.painted-hero')).toBeVisible();
  await expect(page.locator('.ride-car[data-phase="driving"]')).toBeVisible({timeout:11000});
  await expect(page.locator('.painted-hero')).toBeHidden();
  const charged = await page.evaluate(() => JSON.parse(localStorage.getItem('pana-vineri-v1')!));
  expect(charged.balance).toBe(before - Math.round(quotedLei * 100));
  expect(charged.history.filter((entry: {kind: string}) => entry.kind === 'transport')).toHaveLength(1);
  const carBefore = await page.locator('.ride-car').evaluate((element) => ({left: (element as HTMLElement).style.left, top: (element as HTMLElement).style.top}));
  await page.keyboard.down('a');
  await page.waitForTimeout(350);
  await page.keyboard.up('a');
  await expect(page.locator('.painted-hero')).toBeHidden();
  const carAfter = await page.locator('.ride-car').evaluate((element) => ({left: (element as HTMLElement).style.left, top: (element as HTMLElement).style.top}));
  expect(carAfter).not.toEqual(carBefore);
  await expect(dialog(page)).toHaveCount(0); // Nicio misiune nu întrerupe cursa.
  await expect(dialog(page)).toHaveAccessibleName('Banca virtuală', { timeout: 12_000 });
  await expect(dialog(page).locator('[data-challenge="deposit"]')).toBeVisible();
  const arrived = await page.evaluate(() => JSON.parse(localStorage.getItem('pana-vineri-v1')!));
  expect(arrived.balance).toBe(charged.balance);
  await closeDialog(page);
  await expect(page.locator('.ride-car')).toHaveAttribute('data-phase','parked');
  await expect(page.locator('.ride-car')).toBeVisible();
  const parked = await page.locator('.ride-car').evaluate(el=>({left:(el as HTMLElement).style.left,top:(el as HTMLElement).style.top}));
  await page.locator('.money-pill').click();await closeDialog(page);
  expect(await page.locator('.ride-car').evaluate(el=>({left:(el as HTMLElement).style.left,top:(el as HTMLElement).style.top}))).toEqual(parked);
  expect(arrived.currentPlace).toBe('bank');
});

test('episodul de cinci zile păstrează progresul și separă evaluarea finală', async ({ page }) => {
  test.setTimeout(180_000);
  await freshStart(page);

  await dialog(page).getByRole('button', { name: 'Merg direct acasă', exact: true }).click();
  const home = dialog(page);
  await expect(home).toHaveAccessibleName('Casa');
  await openChallenge(page, 'budget');
  await dialog(page).getByRole('button', { name: /Primesc bugetul · 300 lei/ }).click();
  await expectMoneyAfterRides(page, 300);

  // Ziua 1: un răspuns greșit explicat tot permite finalizarea misiunii.
  await openMissionPlace(page, 'school');
  const firstSchool = dialog(page);
  await firstSchool.locator(`[data-action="answer"][data-kind="school"][data-index="${await schoolAnswerIndex(page, false)}"]`).click();
  await expect(firstSchool.locator('.feedback')).toBeVisible();
  await expect(firstSchool.locator('.answer-correct')).toHaveCount(1);
  await firstSchool.getByRole('button', { name: /Am înțeles · închei misiunea/ }).click();
  await openMissions(page);
  await expect(dialog(page).getByText('Misiunea este încheiată')).toBeVisible();
  await buyFood(page);
  await endDay(page);

  await expect(dialog(page)).toHaveAccessibleName('O nouă zi');
  await expect(dialog(page).getByRole('heading', { name: /Marți · Ziua 2 din 5/ })).toBeVisible();
  await expect(page.getByText(/Săpt\. 1 · 2\/5/)).toBeVisible();
  await closeDialog(page);
  await expectMoneyAfterRides(page, 273);

  // Salvarea locală reface aceeași zi și același sold după refresh.
  await page.reload();
  await page.getByRole('button', { name: /Continuă aventura/ }).click();
  await expect(page.getByText(/Săpt\. 1 · 2\/5/)).toBeVisible();
  await expectMoneyAfterRides(page, 273);

  await completeSchool(page);
  await buyFood(page);
  await endDay(page);
  await expect(page.getByText(/Săpt\. 1 · 3\/5/)).toBeVisible();

  // Zilele 3 și 4 păstrează rutina, iar evenimentul neprevăzut apare vineri.
  await completeSchool(page);
  await buyFood(page);
  await endDay(page);
  await expect(page.getByText(/Săpt\. 1 · 4\/5/)).toBeVisible();

  await completeSchool(page);
  await buyFood(page);
  await endDay(page);
  await expect(page.getByText(/Săpt\. 1 · 5\/5/)).toBeVisible();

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

  // Testul final nu schimbă banii, iar raportul explicat poate fi descărcat.
  const finalBalance = await page.locator('.money-pill strong').textContent();
  await summary.getByRole('button', { name: /test final/ }).click();
  await completeAssessment(page, [1, 0, 1, 0, 1]);
  await expect(dialog(page).getByText('5 din 5')).toBeVisible();
  await dialog(page).getByRole('button', { name: 'Înapoi la aventură', exact: true }).click();
  await expect(dialog(page)).toHaveAccessibleName('Mici pași, planuri mari');
  await expect(dialog(page).getByText('5/5')).toBeVisible();
  await expect(page.locator('.money-pill strong')).toHaveText(finalBalance ?? '');

  const downloadPromise = page.waitForEvent('download');
  await dialog(page).getByRole('button', { name: 'Descarcă raportul Word explicat', exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('pana-vineri-raport-educational.docx');
  const downloadedPath = await download.path();
  expect(downloadedPath).not.toBeNull();
});

test('telefonul cere orientare peisaj, apoi interfața încape fără derulare orizontală', async ({ page }) => {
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
  await expect(page.getByRole('region', { name: 'Rotește dispozitivul' })).toBeHidden();
  await page.locator('[data-action="about"]').click();
  await expect(dialog(page)).toHaveAccessibleName('Despre Până Vineri');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'test-results/demo-mobile-title.png' });
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.getByRole('region', { name: 'Rotește dispozitivul' })).toBeHidden();
  await page.getByRole('button', { name: /Joacă|Începe aventura/ }).click();
  await expectNoHorizontalOverflow();
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'test-results/demo-mobile-creator.png' });
  await page.getByRole('button', { name: 'Alege Radu', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Alege Radu', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Original', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByLabel('Pseudonim').fill('Măr');
  await page.getByRole('button', { name: /Acesta sunt eu/ }).click();
  await expect(dialog(page)).toHaveAccessibleName('Bine ai venit!');
  await expectNoHorizontalOverflow();
  await dialog(page).getByRole('button', { name: 'Merg direct acasă', exact: true }).click();
  await openChallenge(page, 'budget');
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
  test.setTimeout(120_000);
  await startWithBudget(page, 'Nucă');
  await closeDialog(page);
  await openMapPlace(page, 'bank');
  const bank = dialog(page);
  await expect(bank).toHaveAccessibleName('Banca virtuală');
  await openChallenge(page, 'deposit');

  await bank.getByLabel('Suma depusă, în lei').fill('50');
  await bank.locator('[data-action="open-deposit"]').click();
  await expectMoneyAfterRides(page, 250);
  await expect(bank.getByText('50 lei puși deoparte')).toBeVisible();
  await expect(bank.getByText('Scadență: ziua 3')).toBeVisible();

  // Depozitul și soldul separat supraviețuiesc unei reîncărcări.
  await page.reload();
  await page.getByRole('button', { name: /Continuă aventura/ }).click();
  await expectMoneyAfterRides(page, 250);
  await openMapPlace(page, 'bank');
  await openChallenge(page, 'deposit');
  await expect(dialog(page).getByText('50 lei puși deoparte')).toBeVisible();

  // Retragerea în ziua 1 întoarce numai principalul, apoi permite un depozit nou.
  await dialog(page).locator('[data-action="close-deposit"]').click();
  await expectMoneyAfterRides(page, 300);
  await expect(dialog(page).locator('[data-action="close-deposit"]')).toHaveCount(0);
  await dialog(page).getByLabel('Suma depusă, în lei').fill('50');
  await dialog(page).locator('[data-action="open-deposit"]').click();
  await expectMoneyAfterRides(page, 250);

  // Două zile complete duc depozitul la scadență.
  await completeSchool(page);
  await buyFood(page);
  await endDay(page);
  await completeSchool(page);
  await buyFood(page);
  await endDay(page);
  await expect(page.getByText(/Săpt\. 1 · 3\/5/)).toBeVisible();
  await closeDialog(page);
  await expectMoneyAfterRides(page, 196);

  await openMapPlace(page, 'bank');
  await openChallenge(page, 'deposit');
  await expect(dialog(page).getByText('Depozitul a ajuns la scadență. Poți încasa suma și dobânda.')).toBeVisible();
  await expect(dialog(page).getByText('+0,5 lei', { exact: true })).toBeVisible();
  await dialog(page).locator('[data-action="close-deposit"]').click();
  await expectMoneyAfterRides(page, 246.5);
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
  await expect(school).toHaveAccessibleName('Provocarea de azi');
  await school.locator('.school-alternatives summary').click();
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
  await expectMoneyAfterRides(page, 308);
  await openMissions(page);
  await expect(dialog(page).getByText('Misiunea este încheiată')).toBeVisible();

  // Exersarea testului clasic după mini-joc nu acordă încă 3 lei în aceeași zi.
  await dialog(page).locator('button.mission[data-place="school"]').click();
  await dialog(page).locator('[data-action="challenge"][data-challenge="school"]').click();
  const practice = dialog(page);
  await practice.locator('[data-action="answer"][data-kind="school"][data-index="0"]').click();
  await practice.getByRole('button', { name: /Am înțeles · închei misiunea/ }).click();
  await expectMoneyAfterRides(page, 308);
  await expect(page.getByRole('status').last()).toContainText('deja finalizată azi');
});

test('lecția contextuală se deschide, oferă feedback și revine la activitate', async ({ page }) => {
  await startWithBudget(page, 'Rouă');
  await closeDialog(page);
  await openMapPlace(page, 'home');
  const home = dialog(page);
  await expect(home).toHaveAccessibleName('Casa');
  await openChallenge(page, 'chore');
  await home.getByRole('button', { name: 'Lecția acestui moment' }).click();

  const lesson = dialog(page);
  await expect(lesson).toHaveAccessibleName('O idee pentru viață');
  await expect(lesson.locator('.lesson-detail')).toBeVisible();
  await lesson.locator('[data-action="lesson-answer"][data-index="0"]').click();
  await expect(lesson.getByRole('status')).toBeVisible();
  await lesson.locator('[data-action="lesson-back"]').click();
  await expect(dialog(page)).toHaveAccessibleName(/Bugetul meu|Fondul de rezervă|Depozitul meu|Un ajutor acasă|Provocarea de azi|Hrana de azi|Provocarea ta/);
  await expect(dialog(page).getByRole('button', { name: 'Lecția acestui moment' })).toBeVisible();
});
