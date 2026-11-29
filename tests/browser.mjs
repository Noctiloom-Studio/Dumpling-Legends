import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try {
 for(const viewport of [{width:390,height:844},{width:1366,height:768}]){
  const context=await browser.newContext({viewport});
  await context.addInitScript(()=>{if(!localStorage.getItem('dumpling-legends.profile.v1'))localStorage.setItem('dumpling-legends.profile.v1',JSON.stringify({name:'Test',coins:10000,gems:300,owned:{bao:1,miso:1,nori:1,suki:1,yuzu:1},team:['bao','miso','nori','suki','yuzu']}));});
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:8000/');
  await page.locator('#title-screen [data-dialog="settings"]').click();await page.locator('#setting-mode').selectOption('manual');await page.locator('#setting-speed').selectOption('4');await page.locator('#setting-fullscreen').uncheck();await page.locator('#setting-motion').check();await page.locator('#settings-close').click();
  await page.locator('#play').click();await page.locator('#village-screen').waitFor({state:'visible'});
  const village=page.locator('#village-screen');
  const layout=await village.evaluate(el=>{const frame=el.getBoundingClientRect();return [...el.querySelectorAll('.activities .tile,.nav .nav-btn,.shortcuts button')].map(button=>{const rect=button.getBoundingClientRect();return {label:button.textContent,visible:rect.width>0&&rect.height>0&&rect.left>=frame.left-1&&rect.right<=frame.right+1&&rect.top>=frame.top-1&&rect.bottom<=frame.bottom+1};});});
  assert.equal(layout.length,12,'Toutes les commandes du village');
  for(const item of layout)assert.ok(item.visible,'Commande visible : '+item.label);
  for(const name of ['campaign','dungeons','raid'])assert.match(await village.locator('.tile[data-dialog="'+name+'"]').evaluate(el=>getComputedStyle(el).backgroundImage),/village-.*\.svg/,'Illustration de '+name);

  await page.locator('[data-dialog="summon"]').click();
  const summon=page.locator('#summon-view');await summon.waitFor({state:'visible'});
  assert.equal(await summon.locator('.banner-heroes .hero-card').count(),2,'Deux héros vedettes');
  assert.match(await summon.locator('.banner').evaluate(el=>getComputedStyle(el).backgroundImage),/summon-sanctuary\.svg/);
  const loaded=await page.evaluate(async()=>{const image=new Image();image.src='assets/ui/summon-sanctuary.svg';await image.decode();return image.naturalWidth>0;});
  assert.ok(loaded,'Illustration du sanctuaire chargée');
  for(const id of ['rates-button','summon-one','summon-ten','daily-claim','open-collection']){
    const within=await page.locator('#'+id).evaluate(el=>{const r=el.getBoundingClientRect(),v=el.closest('#summon-view').getBoundingClientRect();return r.width>0&&r.height>0&&r.left>=v.left-1&&r.right<=v.right+1&&r.top>=v.top-1&&r.bottom<=v.bottom+1;});
    assert.ok(within,'Commande invocation visible : '+id);
  }
  await page.locator('#rates-button').click();await page.locator('#gacha-rates').waitFor({state:'visible'});
  await page.locator('#gacha-rates button').click();
  await page.locator('#open-collection').click();await page.locator('#collection-view').waitFor({state:'visible'});
  const portraits=await page.locator('#collection-grid svg[data-hero-art]').evaluateAll(nodes=>nodes.map(el=>({id:el.dataset.heroArt,shape:el.querySelector('path').getAttribute('d'),locked:el.closest('.hero-card').classList.contains('locked-hero')})));
  assert.equal(portraits.length,12,'Douze portraits');
  assert.equal(new Set(portraits.map(p=>p.id)).size,12,'Identifiants uniques');
  assert.equal(new Set(portraits.map(p=>p.shape)).size,12,'Silhouettes individuelles');
  assert.equal(portraits.filter(p=>p.locked).length,7,'Héros non découverts masqués');
  await page.locator('#collection-grid .hero-card-action').first().click();await page.locator('#hero-view').waitFor({state:'visible'});
  assert.equal(await page.locator('#hero-detail svg[data-hero-art]').count(),1,'Portrait dans la fiche');
  await page.locator('#hero-return').click();await page.locator('#collection-view').waitFor({state:'visible'});
  const collection=page.locator('#collection-view');
  assert.equal(await page.locator('#collection-progress').evaluate(el=>el.value),5,'Progression collection');
  assert.equal(await page.locator('#collection-progress').evaluate(el=>el.max),12);
  await page.locator('#hero-filter').selectOption('owned');
  assert.equal(await page.locator('#collection-grid .hero-card').count(),5);
  await page.locator('#hero-filter').selectOption('SSR');
  assert.equal(await page.locator('#collection-grid .hero-card').count(),2);
  assert.equal(await page.locator('#collection-grid .locked-hero').count(),2);
  await page.locator('#hero-filter').selectOption('all');
  const columns=await page.locator('#collection-grid').evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);
  assert.equal(columns,viewport.width>=1050?6:viewport.width>=700?4:3,'Grille adaptée');
  assert.ok(await collection.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Collection sans débordement horizontal');
  await page.locator('#open-team').click();
  const team=page.locator('#team-view');await team.waitFor({state:'visible'});
  assert.equal(await team.locator('.team-slot').count(),5,'Cinq positions');
  assert.equal(await team.locator('.team-slot svg[data-hero-art]').count(),5);
  assert.ok(await team.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Équipe sans débordement horizontal');
  const first=await team.locator('.team-slot svg[data-hero-art]').first().getAttribute('data-hero-art');
  await team.locator('.team-slot').first().getByRole('button',{name:/Descendre/}).click();
  assert.equal(await team.locator('.team-slot svg[data-hero-art]').nth(1).getAttribute('data-hero-art'),first,'Réorganisation');
  await team.locator('.team-slot').nth(1).getByRole('button',{name:/Monter/}).click();
  assert.equal(await team.locator('.team-slot svg[data-hero-art]').first().getAttribute('data-hero-art'),first,'Ordre restauré');
  await page.locator('#team-return').click();await collection.waitFor({state:'visible'});
  await page.locator('#collection-summon').click();await summon.waitFor({state:'visible'});
  await page.locator('#gacha-back').click();await village.waitFor({state:'visible'});
  await page.locator('[data-dialog="dungeons"]').click();
  const dungeon=page.locator('#dungeon-screen');await dungeon.waitFor({state:'visible'});
  assert.equal(await dungeon.locator('.dungeon-card').count(),4,'Quatre donjons');
  for(const area of ['forge','jade','moon','treasure']){
    await dungeon.locator('.dungeon-card[data-area="'+area+'"]').click();
    assert.equal(await dungeon.getAttribute('data-area'),area);
    assert.match(await dungeon.locator('.adventure-banner').evaluate(el=>getComputedStyle(el).backgroundImage),new RegExp('adventure-'+area+'\\.svg'));
    assert.equal(await dungeon.locator('.campaign-stage').count(),5);
  }
  assert.ok(await dungeon.locator('.campaign-content').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await page.locator('#dungeon-back').click();await village.waitFor({state:'visible'});
  await page.locator('[data-dialog="raid"]').click();
  const raid=page.locator('#raid-screen');await raid.waitFor({state:'visible'});
  assert.equal(await raid.locator('svg[data-raid-art]').count(),3,'Trois boss illustrés');
  for(const id of ['oni','turtle','moon-dragon']){
    await raid.locator('.raid-card[data-area="'+id+'"]').click();
    assert.equal(await raid.locator('.raid-card[aria-pressed="true"]').getAttribute('data-area'),id);
    assert.equal(await raid.locator('.campaign-stage').count(),3);
  }
  await page.locator('#raid-back').click();await village.waitFor({state:'visible'});
  await page.locator('[data-dialog="campaign"]').click();
  const campaignView=page.locator('#campaign-screen');await campaignView.waitFor({state:'visible'});
  assert.equal(await campaignView.getAttribute('data-area'),'lanterns');
  assert.match(await campaignView.locator('.adventure-banner').evaluate(el=>getComputedStyle(el).backgroundImage),/adventure-lanterns\.svg/);
  assert.equal(await campaignView.locator('#campaign-levels .campaign-stage').count(),10);
  assert.ok(await campaignView.locator('.campaign-content').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  const decoded=await page.evaluate(async()=>{for(const area of ['lanterns','mist','celestial','forge','jade','moon','treasure']){const img=new Image();img.src='assets/ui/adventure-'+area+'.svg';await img.decode();if(!img.naturalWidth)return false;}return true;});
  assert.ok(decoded,'Sept décors chargés');
  await page.locator('#campaign-enter').click();assert.equal(await page.locator('#battle-mode').inputValue(),'manual');await page.locator('#battle-start').click();
  await page.locator('#manual-actor').waitFor({state:'visible'});await page.locator('#battle-enemies .battle-target:visible').first().waitFor({state:'visible'});const turn=await page.locator('#battle-turn').textContent();await page.waitForTimeout(800);assert.equal(await page.locator('#battle-turn').textContent(),turn,'Attente du choix');
  await page.locator('#battle-enemies .battle-target:visible').first().click();await page.locator('#manual-confirm').click();await page.locator('#battle-auto').click();await page.locator('#battle-result').waitFor({state:'visible',timeout:30000});assert.equal(await page.locator('#battle-result-title').textContent(),'Victoire !');
  await page.locator('#battle-village').click();await page.locator('#campaign-back').click();await page.locator('[data-dialog="inventory"]').click();const inventory=page.locator('#inventory-view');
  await inventory.waitFor({state:'visible'});
  assert.ok(await inventory.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Inventaire sans débordement horizontal');
  assert.ok(await page.locator('#inventory-grid svg[data-equipment-art]').count()>=3,'Icônes des objets possédés');
  await page.locator('#inventory-filter').selectOption('weapon');
  assert.equal(await page.locator('#inventory-grid .equipment-card').count(),await page.locator('#inventory-grid .equipment-badge').filter({hasText:'Arme'}).count(),'Filtre armes');
  await page.locator('#inventory-filter').selectOption('all');
  await page.locator('#inventory-forge').click();
  const forge=page.locator('#forge-view');await forge.waitFor({state:'visible'});
  assert.ok(await forge.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Forge sans débordement horizontal');
  const forgeCards=await page.locator('#forge-list .forge-card').count();
  assert.ok(forgeCards>=3);
  assert.equal(await page.locator('#forge-list svg[data-equipment-art]').count(),forgeCards);
  assert.equal(await page.locator('#forge-list .forge-level span').count(),forgeCards*5);
  await page.locator('#forge-list button:not(:disabled)').first().click();await page.locator('#forge-status').getByText('Modification enregistrée.').waitFor();await page.locator('#gacha-back').click();await page.locator('[data-dialog="quests"]').click();await page.locator('#missions-daily').click();assert.equal(await page.locator('#missions-daily').isDisabled(),true);
  await page.reload();await page.locator('#title-screen [data-dialog="settings"]').click();assert.equal(await page.locator('#setting-mode').inputValue(),'manual');assert.equal(await page.locator('#setting-speed').inputValue(),'4');assert.equal(await page.locator('#setting-fullscreen').isChecked(),false);
  const original=await page.evaluate(()=>JSON.parse(localStorage.getItem('dumpling-legends.profile.v1')));const download=page.waitForEvent('download');await page.locator('#save-export').click();const exported=await download;assert.match(exported.suggestedFilename(),/dumpling-legends-sauvegarde.*\.json$/);
  await page.locator('#save-file').setInputFiles({name:'invalide.json',mimeType:'application/json',buffer:Buffer.from('{}')});await page.locator('#save-preview').getByText(/invalides/).waitFor();assert.equal(await page.locator('#save-import').isDisabled(),true);
  await page.locator('#save-file').setInputFiles({name:'progression.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...original,name:'Import test'}))});await page.locator('#save-preview').getByText(/Sauvegarde valide/).waitFor();page.once('dialog',d=>d.dismiss());await page.locator('#save-import').click();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('dumpling-legends.profile.v1')).name),original.name);
  page.once('dialog',d=>d.accept());await page.locator('#save-import').click();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('dumpling-legends.profile.v1')).name),'Import test');page.once('dialog',d=>d.accept());await page.locator('#save-restore').click();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('dumpling-legends.profile.v1')).name),original.name);
  assert.deepEqual(errors,[],'Exceptions JavaScript');await context.close();console.log('Parcours Chromium',viewport,'OK');
 }
} finally {await browser.close();}
