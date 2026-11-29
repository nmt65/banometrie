import {test,expect,type Page} from '@playwright/test';
const dlg=(p:Page)=>p.getByRole('dialog');
async function close(p:Page){for(let attempt=0;attempt<3;attempt++){if(!(await dlg(p).isVisible().catch(()=>false)))break;await dlg(p).getByRole('button',{name:'Închide',exact:true}).click();}}
async function menu(p:Page,action:string){await close(p);await p.locator('.android-menu').click();const journalActions=['wallet','transactions','wishlist','reports','progress','phone'];if(journalActions.includes(action))await dlg(p).locator('[data-action="journal"]').click();else if(action==='account')await dlg(p).locator('[data-action="settings"]').click();await dlg(p).locator(`[data-action="${action}"]`).click();}
async function place(p:Page,id:string){await close(p);if(['school','market','home'].includes(id)){await p.locator('.android-quest').click();await dlg(p).locator(`[data-action="place"][data-place="${id}"]`).click();await p.waitForTimeout(250);return;}await p.locator(`.building-entry[data-place="${id}"]`).click();await dlg(p).waitFor({timeout:15000});await p.waitForTimeout(250);}
async function challenge(p:Page,id:string){await dlg(p).locator(`[data-action="challenge"][data-challenge="${id}"]`).click();}
async function start(p:Page){await p.goto('/');await p.evaluate(()=>localStorage.clear());await p.reload();await p.locator('[data-action="create"]').click();await p.locator('#nickname').fill('Vineri');await p.locator('#grade').selectOption('XII');await p.locator('[data-action="begin"]').click();await dlg(p).locator('[data-action="place"]').click();await challenge(p,'budget');await dlg(p).locator('[data-action="start"]').click();}
const saved=(p:Page)=>p.evaluate(()=>JSON.parse(localStorage.getItem('pana-vineri-v1')!));

test('amânare, confirmare, telefon și afacere păstrează bani și alegeri după reîncărcare',async({page})=>{
 await start(page);expect((await saved(page)).profile.grade).toBe('XII');
 await place(page,'clothes');await challenge(page,'clothes');await dlg(page).locator('[data-action="buy"][data-item="headphones"]').click();
 expect((await saved(page)).balance).toBe(30000);
 await dlg(page).locator('[data-action="defer-buy"]').click();
 expect((await saved(page)).deferredPurchases).toHaveLength(1);
 await place(page,'market');await challenge(page,'shopping');
 for(const choice of ['main-budget','drink-budget','snack-budget'])await dlg(page).locator(`[data-action="cart-choose"][data-choice="${choice}"]`).click();
 await dlg(page).locator('[data-action="cart-checkout"]').click();
 const afterFood=await saved(page);expect(afterFood.fedDays).toContain(1);expect(afterFood.needs).toBe(16000);
 await place(page,'school');await challenge(page,'school');await dlg(page).locator('[data-action="answer"]').first().click();await dlg(page).locator('[data-action="complete-quiz"]').click();
 await menu(page,'phone');await dlg(page).locator('[data-action="phone-choice"][data-scenario="otp"][data-choice="verify-official"]').click();
 expect((await saved(page)).phoneDecisions).toHaveLength(1);
 await place(page,'home');await challenge(page,'business');await dlg(page).locator('[data-action="business-run"][data-quantity="3"][data-unit-price="700"]').click();
 expect((await saved(page)).businessRuns[0].profit).toBe(1200);
 await close(page);await page.locator('.android-quest').click();await dlg(page).locator('[data-action="end-day"]').click();
 await menu(page,'wishlist');await dlg(page).locator('[data-action="review-buy"]').click();const before=(await saved(page)).balance;
 await dlg(page).locator('[data-action="confirm-buy"]').click();expect((await saved(page)).balance).toBe(before-4500);
 await page.reload();await page.locator('[data-action="continue"]').click();expect((await saved(page)).inventory).toContain('headphones');
 await expect(page.locator('.android-day')).toContainText('2/5');
});

test('două săptămâni au rapoarte distincte, urgența apare vineri și comparația nu schimbă aventura',async({page})=>{
 test.setTimeout(150000);await start(page);
 await place(page,'cinema');await challenge(page,'cinema');await dlg(page).locator('[data-action="buy"][data-item="cinema"]').click();await dlg(page).locator('[data-action="confirm-buy"]').click();
 let firstReport:any;
 for(let day=1;day<=10;day++){
  await place(page,'school');await challenge(page,'school');await dlg(page).locator('[data-action="answer"]').first().click();await dlg(page).locator('[data-action="complete-quiz"]').click();
  await place(page,'market');await challenge(page,'meal');await dlg(page).locator('[data-action="food"][data-option="standard"]').click();
  await close(page);await page.locator('.android-quest').click();
  if(day===3)await expect(dlg(page).locator('[data-action="emergency"]')).toHaveCount(0);
  if(day===5){await dlg(page).locator('[data-action="emergency"]').click();await dlg(page).locator('[data-action="repair"][data-choice="repair"]').click();await page.locator('.android-quest').click();}
  await dlg(page).locator('[data-action="end-day"]').click();
  if(day===5){firstReport=(await saved(page)).reports[0];expect(firstReport.toDay).toBe(5);const snapshot=JSON.stringify(await saved(page));await dlg(page).locator('[data-action="compare"]').click();expect(JSON.stringify(await saved(page))).toBe(snapshot);await dlg(page).locator('[data-action="free-play"]').click();await expect(page.locator('.flash-mission')).toBeVisible();await page.locator('.flash-mission').click();await dlg(page).locator('[data-action="answer"]').first().click();await dlg(page).locator('[data-action="complete-quiz"]').click();expect((await saved(page)).claimed).toContain('surprise:6');}
 }
 const state=await saved(page);expect(state.reports).toHaveLength(2);expect(state.reports[0]).toEqual(firstReport);expect(state.reports[1].toDay).toBe(10);
 await page.reload();await page.locator('[data-action="continue"]').click();await menu(page,'reports');await expect(dlg(page).locator('.report-link')).toHaveCount(2);
});
