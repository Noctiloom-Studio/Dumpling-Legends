import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try {
 for(const viewport of [{width:390,height:844},{width:1366,height:768}]){
  const context=await browser.newContext({viewport});
  await context.addInitScript(()=>{if(!localStorage.getItem('dumpling-legends.profile.v1'))localStorage.setItem('dumpling-legends.profile.v1',JSON.stringify({name:'Test',coins:10000,gems:300,owned:{bao:1,miso:1,nori:1,suki:1,yuzu:1},team:['bao','miso','nori','suki','yuzu']}));});
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:8000/');
  await page.locator('#title-screen [data-dialog="settings"]').click();await page.locator('#setting-mode').selectOption('manual');await page.locator('#setting-speed').selectOption('4');await page.locator('#setting-fullscreen').uncheck();await page.locator('#setting-motion').check();await page.locator('#settings-dialog button').click();
  await page.locator('#play').click();await page.locator('#village-screen').waitFor({state:'visible'});
  await page.locator('[data-dialog="campaign"]').click();await page.locator('#campaign-enter').click();assert.equal(await page.locator('#battle-mode').inputValue(),'manual');await page.locator('#battle-start').click();
  await page.locator('#manual-actor').waitFor({state:'visible'});await page.locator('#battle-enemies .battle-target:visible').first().waitFor({state:'visible'});const turn=await page.locator('#battle-turn').textContent();await page.waitForTimeout(800);assert.equal(await page.locator('#battle-turn').textContent(),turn,'Attente du choix');
  await page.locator('#battle-enemies .battle-target:visible').first().click();await page.locator('#manual-confirm').click();await page.locator('#battle-auto').click();await page.locator('#battle-result').waitFor({state:'visible',timeout:30000});assert.equal(await page.locator('#battle-result-title').textContent(),'Victoire !');
  await page.locator('#battle-village').click();await page.locator('#campaign-back').click();await page.locator('[data-dialog="inventory"]').click();await page.locator('#inventory-forge').click();await page.locator('#forge-list button:not(:disabled)').first().click();await page.locator('#forge-status').getByText('Modification enregistrée.').waitFor();await page.locator('#gacha-back').click();await page.locator('[data-dialog="quests"]').click();await page.locator('#missions-daily').click();assert.equal(await page.locator('#missions-daily').isDisabled(),true);
  assert.deepEqual(errors,[],'Exceptions JavaScript');await context.close();console.log('Parcours Chromium',viewport,'OK');
 }
} finally {await browser.close();}
