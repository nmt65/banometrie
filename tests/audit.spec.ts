import {test,expect,type Page} from '@playwright/test';

async function start(page:Page){
  await page.setViewportSize({width:844,height:390});await page.goto('/');
  await page.locator('[data-action="create"]').click();await page.locator('[data-action="begin"]').click();
  await page.getByRole('button',{name:'Merg direct acasă',exact:true}).click();
  await page.locator('[data-challenge="budget"]').click();await page.locator('[data-action="start"]').click();
  await page.locator('.close-btn').click();
}
async function close(page:Page){while(await page.getByRole('dialog').isVisible().catch(()=>false))await page.locator('.close-btn').click();}
async function settings(page:Page){await close(page);await page.locator('.android-menu').click();await page.getByRole('dialog').locator('[data-action="settings"]').click();}

test('audit: saved preferences and reflection survive feedback, reopening and reload',async({page})=>{
  await start(page);await settings(page);
  await page.locator('#sound').check();await page.locator('#reduced').check();await page.locator('#voices').uncheck();await page.locator('#car-sound').uncheck();
  await page.reload();await page.locator('[data-action="continue"]').click();await settings(page);
  await expect(page.locator('#sound')).toBeChecked();await expect(page.locator('#reduced')).toBeChecked();await expect(page.locator('#voices')).not.toBeChecked();await expect(page.locator('#car-sound')).not.toBeChecked();
  const openReflection=async()=>{await close(page);await page.locator('.android-menu').click();await page.locator('[data-action="journal"]').click();await page.locator('[data-action="progress"]').click();await page.locator('[data-action="followup"]').click();};
  await openReflection();await page.locator('#followup-answer').selectOption({label:'De mai multe ori'});await page.locator('[data-action="save-followup"]').click();
  await expect(page.locator('#followup-answer')).toHaveValue('De mai multe ori');await expect(page.getByText('Salvat: De mai multe ori',{exact:true})).toBeVisible();
  await openReflection();await expect(page.locator('#followup-answer')).toHaveValue('De mai multe ori');
  await page.reload();await page.locator('[data-action="continue"]').click();await openReflection();await expect(page.locator('#followup-answer')).toHaveValue('De mai multe ori');
});

test('audit: Enter validates the account form and Escape restores the opening control',async({page})=>{
  await page.goto('/');const opener=page.locator('.title-actions [data-action="account"]');await opener.click();
  await page.locator('#account-password').focus();await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toContainText('Completează adresa și parola');
  await page.keyboard.press('Escape');await expect(opener).toBeFocused();
});

test('audit: portrait entry and help are accessible while the city requires landscape',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto('/');
  await expect(page.locator('.orientation-gate')).toHaveCount(0);
  await page.locator('[data-action="about"]').click();await expect(page.getByRole('dialog')).toContainText('simulare educațională');await page.keyboard.press('Escape');
  await page.locator('[data-action="create"]').click();await expect(page.getByRole('region',{name:'Rotește dispozitivul'})).toBeVisible();
  await page.getByRole('region',{name:'Rotește dispozitivul'}).locator('[data-action="menu"]').click();await expect(page.locator('.title-actions')).toBeVisible();
});

test('audit: reserve journal displays lei and internal allocation without changing total',async({page})=>{
  await start(page);await settings(page);await page.locator('#reduced').check();await close(page);
  await page.locator('.building-entry[data-place="bank"]').click();
  const ride=page.locator('[data-action="ride-confirm"][data-provider="bolt"]');if(await ride.isVisible())await ride.click();
  await page.locator('[data-challenge="reserve"]').click();await expect(page.getByRole('dialog')).toHaveAccessibleName('Fondul de rezervă');
  const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('pana-vineri-v1')!).balance);
  for(const amount of ['7','10','0.50']){await page.locator('#reserve-amount').fill(amount);await page.locator('[data-action="reserve"][data-sign="1"]').click();}
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('pana-vineri-v1')!).balance)).toBe(before);
  await close(page);await page.locator('.android-menu').click();await page.locator('[data-action="journal"]').click();await page.locator('[data-action="transactions"]').click();
  const rows=page.locator('.journal-list article').filter({hasText:'Alocare în rezervă'});await expect(rows).toHaveCount(3);
  await expect(rows.nth(0)).toContainText('0,5 lei');await expect(rows.nth(1)).toContainText('10 lei');await expect(rows.nth(2)).toContainText('7 lei');
  await expect(rows.first()).toContainText('totalul banilor nu se schimbă');await expect(rows.first()).not.toContainText('reserve');
});

test('audit: the open phone leaves laptop money, menu and interaction controls reachable',async({page})=>{
  await start(page);await page.setViewportSize({width:1280,height:650});
  await page.locator('.phone-dock-button').click();await expect(page.locator('.phone-device')).toBeVisible();
  const collisions=await page.evaluate(()=>{
    const phone=document.querySelector('.dialog:has(.phone-device)')!.getBoundingClientRect();
    return ['.money-pill','.android-menu','.android-day','#interact-nearby'].filter(selector=>{
      const element=document.querySelector<HTMLElement>(selector);if(!element)return false;
      const box=element.getBoundingClientRect();return box.width>0&&box.height>0&&box.left<phone.right&&box.right>phone.left&&box.top<phone.bottom&&box.bottom>phone.top;
    });
  });
  expect(collisions).toEqual([]);
  await page.locator('.money-pill').click();await expect(page.getByRole('dialog')).toHaveAccessibleName('Banii tăi, pe înțeles');
});

test('NPC revisits change the bubble and do not replay the recorded introduction',async({page})=>{
  await page.addInitScript(()=>{
    const root=window as typeof window & {npcPlaybackCount:number};root.npcPlaybackCount=0;
    if(typeof AudioBufferSourceNode==='undefined')return;
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args:Parameters<AudioBufferSourceNode['start']>){if(this.buffer&&this.buffer.duration>1)root.npcPlaybackCount++;return Reflect.apply(start,this,args);};
  });
  await page.setViewportSize({width:844,height:390});await page.goto('/');
  await page.locator('[data-action="create"]').click();await page.locator('[data-action="begin"]').click();await page.getByRole('button',{name:'Merg direct acasă',exact:true}).click();
  const bubble=page.locator('.speech-bubble .voice-transcript');const first=await bubble.innerText();
  await expect.poll(()=>page.evaluate(()=>(window as typeof window & {npcPlaybackCount:number}).npcPlaybackCount)).toBe(1);
  await page.locator('.close-btn').click();await page.locator('.building-entry[data-place="home"]').click();const second=await bubble.innerText();expect(second).not.toBe(first);
  await page.locator('.close-btn').click();await page.locator('.building-entry[data-place="home"]').click();expect(await bubble.innerText()).not.toBe(second);
  await page.waitForTimeout(400);expect(await page.evaluate(()=>(window as typeof window & {npcPlaybackCount:number}).npcPlaybackCount)).toBe(1);
});
