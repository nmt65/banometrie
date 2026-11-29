import {test,expect,type Page} from '@playwright/test';
const dlg=(p:Page)=>p.getByRole('dialog');
async function close(p:Page){for(let attempt=0;attempt<3;attempt++){if(!(await dlg(p).isVisible().catch(()=>false)))break;await dlg(p).getByRole('button',{name:'Închide',exact:true}).click();}}
async function menu(p:Page,action:string){await close(p);if(action==='phone'){await p.locator('.phone-dock-button[data-action="phone-app"][data-app="home"]').click();return;}await p.locator('.android-menu').click();const journalActions=['wallet','transactions','wishlist','reports','progress'];if(journalActions.includes(action))await dlg(p).locator('[data-action="journal"]').click();else if(action==='account')await dlg(p).locator('[data-action="settings"]').click();await dlg(p).locator(`[data-action="${action}"]`).click();}
async function confirmRide(p:Page){if(await dlg(p).locator('[data-action="ride-confirm"]').first().isVisible().catch(()=>false)){await dlg(p).locator('[data-action="ride-confirm"][data-provider="bolt"]').click();await expect(p.locator('.ride-car[data-active="true"]')).toBeVisible();await dlg(p).waitFor({timeout:12000});}}
async function place(p:Page,id:string){await close(p);if(['school','market','home'].includes(id)){await p.locator('.android-quest').click();await dlg(p).locator(`[data-action="place"][data-place="${id}"]`).click();await confirmRide(p);return;}await p.locator(`.building-entry[data-place="${id}"]`).click();await dlg(p).waitFor({timeout:15000});await confirmRide(p);}
async function challenge(p:Page,id:string){await dlg(p).locator(`[data-action="challenge"][data-challenge="${id}"]`).click();}
async function start(p:Page){await p.goto('/');await p.evaluate(()=>localStorage.clear());await p.reload();await p.locator('[data-action="create"]').click();await p.locator('#nickname').fill('Vineri');await p.locator('#grade').selectOption('XII');await p.locator('[data-action="begin"]').click();await dlg(p).locator('[data-action="place"]').click();await challenge(p,'budget');await dlg(p).locator('[data-action="start"]').click();}
const saved=(p:Page)=>p.evaluate(()=>JSON.parse(localStorage.getItem('pana-vineri-v1')!));

test('amânare, confirmare, telefon și afacere păstrează bani și alegeri după reîncărcare',async({page})=>{
 await start(page);expect((await saved(page)).profile.grade).toBe('XII');
 await place(page,'clothes');await challenge(page,'clothes');const beforeReview=(await saved(page)).balance;await dlg(page).locator('[data-action="buy"][data-item="headphones"]').click();
 expect((await saved(page)).balance).toBe(beforeReview);
 await dlg(page).locator('[data-action="defer-buy"]').click();
 expect((await saved(page)).deferredPurchases).toHaveLength(1);
 await place(page,'market');await challenge(page,'shopping');
 for(const choice of ['main-budget','drink-budget','snack-budget'])await dlg(page).locator(`[data-action="cart-choose"][data-choice="${choice}"]`).click();
 await dlg(page).locator('[data-action="cart-checkout"]').click();
 const afterFood=await saved(page);expect(afterFood.fedDays).toContain(1);expect(afterFood.needs).toBe(16000);
 await place(page,'school');await challenge(page,'school');await dlg(page).locator('[data-action="answer"]').first().click();await dlg(page).locator('[data-action="complete-quiz"]').click();
 await menu(page,'phone');await dlg(page).locator('[data-action="phone-app"][data-app="safety"]').click();await dlg(page).locator('[data-action="phone-choice"][data-scenario="otp"][data-choice="verify-official"]').click();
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
 test.setTimeout(300000);await start(page);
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

test('telefonul compact confirmă cumpărăturile și invitația nu plătește cursa automat',async({page})=>{
 await page.setViewportSize({width:844,height:390});await start(page);await menu(page,'phone');
 const phone=dlg(page).locator('.phone-device');await expect(phone).toBeVisible();
 expect(await phone.evaluate(el=>el.getBoundingClientRect().width)).toBeLessThan(340);
 await phone.locator('[data-action="phone-app"][data-app="shop"]').first().click();
 const before=(await saved(page)).balance;await dlg(page).locator('[data-action="online-review"][data-product="ebook"]').click();
 expect((await saved(page)).balance).toBe(before);await dlg(page).locator('[data-action="online-confirm"]').click();
 expect((await saved(page)).balance).toBe(before-1200);expect((await saved(page)).onlineOrders).toHaveLength(1);
 await expect(dlg(page).locator('[data-action="online-review"][data-product="ebook"]')).toBeDisabled();
 await dlg(page).locator('[data-action="phone-app"][data-app="home"]').first().click();
 await dlg(page).locator('.phone-notification').click();
 const reply=dlg(page).locator('[data-action="phone-reply"][data-reply="join"]');
 await reply.click();await expect(dlg(page)).toHaveAccessibleName('Compară cursa');
 expect((await saved(page)).balance).toBe(before-1200);expect((await saved(page)).rides).toHaveLength(0);
 await expect(dlg(page).locator('[data-action="ride-confirm"][data-provider="bolt"]')).toBeInViewport({ratio:1});
 await expect(dlg(page).locator('[data-action="ride-confirm"][data-provider="uber"]')).toBeInViewport({ratio:1});
 await dlg(page).locator('.close-btn').click();
 await page.reload();await page.locator('[data-action="continue"]').click();
 expect((await saved(page)).onlineOrders).toHaveLength(1);expect((await saved(page)).balance).toBe(before-1200);
});

test('telefonul rămâne peste hartă fără să blocheze meniul, banii sau mersul',async({page})=>{
 await page.setViewportSize({width:844,height:390});await start(page);await menu(page,'phone');
 await expect(dlg(page)).toHaveAttribute('aria-modal','false');
 await expect(page.locator('.android-game')).not.toHaveAttribute('inert','');
 const hero=page.locator('.painted-hero');const before=await hero.evaluate(el=>(el as HTMLElement).style.left);
 await page.keyboard.down('d');await page.waitForTimeout(300);await page.keyboard.up('d');
 expect(await hero.evaluate(el=>(el as HTMLElement).style.left)).not.toBe(before);
 await page.locator('.money-pill').click();await expect(dlg(page)).toHaveAccessibleName('Banii tăi, pe înțeles');
 await menu(page,'phone');await page.locator('.android-menu').click();
 await expect(dlg(page)).toHaveAccessibleName('Pauză de explorare');
 await expect(page.locator('.phone-device')).toHaveCount(0);
});

test('motorul mașinii produce semnal audio și setarea de oprire se păstrează',async({page})=>{
 const audioErrors:string[]=[];page.on('pageerror',error=>audioErrors.push(error.message));
 await page.addInitScript(()=>{
  const root=window as typeof window & {rideMeters?:AnalyserNode[]};root.rideMeters=[];
  if(typeof AudioNode==='undefined')return;
  const original=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(...args:Parameters<AudioNode['connect']>){
   if(args[0]===this.context.destination){const meter=this.context.createAnalyser();meter.fftSize=2048;Reflect.apply(original,this,[meter]);Reflect.apply(original,meter,[this.context.destination]);root.rideMeters!.push(meter);return args[0];}
   return Reflect.apply(original,this,args);
  } as typeof AudioNode.prototype.connect;
 });
 await start(page);await menu(page,'settings');await page.locator('#voices').uncheck();await expect(page.locator('#car-sound')).toBeChecked();await close(page);
 await page.locator('.building-entry[data-place="bank"]').click();
 await page.evaluate(()=>{(window as typeof window & {rideMeters:AnalyserNode[]}).rideMeters=[];});
 await dlg(page).locator('[data-action="ride-confirm"][data-provider="bolt"]').click();
 await expect(page.locator('.ride-car')).toHaveAttribute('data-phase','driving',{timeout:11000});
 const rms=await page.evaluate(async()=>{let peak=0;for(let i=0;i<6;i++){for(const meter of (window as typeof window & {rideMeters:AnalyserNode[]}).rideMeters){const data=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(data);peak=Math.max(peak,Math.sqrt(data.reduce((sum,n)=>sum+n*n,0)/data.length));}await new Promise(resolve=>setTimeout(resolve,50));}return peak;});
 const supportsAudio=await page.evaluate(()=>typeof window.AudioContext==='function'||typeof (window as typeof window & {webkitAudioContext?:unknown}).webkitAudioContext==='function');
 if(supportsAudio){expect(rms).toBeGreaterThan(0.003);expect(rms).toBeLessThan(0.08);}else{expect(rms).toBe(0);test.info().annotations.push({type:'capability',description:'Web Audio absent in this browser runner; verified graceful silent fallback and settings instead.'});}
 await expect(dlg(page)).toHaveAccessibleName('Banca virtuală',{timeout:12000});
 await menu(page,'settings');await page.locator('#car-sound').uncheck();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('pv-preferences-v1')!).carSound)).toBe(false);
 await page.reload();await page.locator('[data-action="continue"]').click();await menu(page,'settings');
 await expect(page.locator('#car-sound')).not.toBeChecked();expect(audioErrors).toEqual([]);
});
