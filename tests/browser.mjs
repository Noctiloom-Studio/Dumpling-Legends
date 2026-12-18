import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const baseURL=process.env.DUMPLING_TEST_URL||'http://127.0.0.1:8000/';
// Les parcours historiques visent l'interface classique ; le nouveau jeu a son propre parcours (fin de fichier).
const classicURL=new URL('classique.html',baseURL).href;
const captureDir=process.env.DUMPLING_CAPTURES;
if(captureDir)fs.mkdirSync(captureDir,{recursive:true});
async function capture(page,viewport,name){
 if(!captureDir)return;
 await page.screenshot({path:captureDir+'/'+viewport.width+'x'+viewport.height+'-'+name+'.png',animations:'disabled'});
}
async function assertVillageComposition(village,viewport){
 const result=await village.evaluate(el=>{
  const world=el.querySelector('.village-world'),heading=world.querySelector('.village-heading'),dock=world.querySelector('.shortcuts'),activities=el.querySelector('.activities');
  const w=world.getBoundingClientRect(),h=heading.getBoundingClientRect(),d=dock.getBoundingClientRect(),a=activities.getBoundingClientRect();
  const buttons=[...el.querySelectorAll('.hud button,.shortcuts button,.activities .tile')];
  return {title:heading.querySelector('h2').textContent,clearSpace:d.top-h.bottom, dockAtBottom:w.bottom-d.bottom, separated:w.bottom<=a.top+1||w.right<=a.left+1, clipped:buttons.filter(b=>{const r=b.getBoundingClientRect(),p=b.closest('.hud,.shortcuts,.activities').getBoundingClientRect();return r.width<=0||r.height<43||r.left<p.left-1||r.right>p.right+1||r.top<p.top-1||r.bottom>p.bottom+1;}).map(b=>b.textContent.trim()),horizontal:el.scrollWidth>el.clientWidth+1};
 });
 assert.equal(result.title,'Le village des lanternes');
 assert.ok(result.clearSpace>=20,'Décor dégagé : '+JSON.stringify(viewport));
 assert.ok(result.dockAtBottom>=0&&result.dockAtBottom<=20,'Raccourcis au pied du décor');
 assert.ok(result.separated,'Activités séparées du décor');
 assert.deepEqual(result.clipped,[],'Commandes non rognées');
 assert.equal(result.horizontal,false,'Village sans débordement horizontal');
}
async function assertInvocationComposition(view,viewport){
 const result=await view.evaluate(el=>{
  const banner=el.querySelector('.banner'),controls=el.querySelector('.invocation-controls'),links=el.querySelector('.invocation-links');
  const a=banner.getBoundingClientRect(),b=controls.getBoundingClientRect();
  const portraits=[...banner.querySelectorAll('svg[data-hero-art]')];
  const buttons=[...controls.querySelectorAll('button')];
  return {separated:a.bottom<=b.top+1||a.right<=b.left+1,portraitHeights:portraits.map(p=>p.getBoundingClientRect().height),links:links.querySelectorAll('button').length,horizontal:el.scrollWidth>el.clientWidth+1,clipped:buttons.filter(x=>{const r=x.getBoundingClientRect();return r.height<43||r.left<b.left-1||r.right>b.right+1||r.top<b.top-1||r.bottom>b.bottom+1;}).map(x=>x.id)};
 });
 assert.ok(result.separated,'Bannière et tirages séparés : '+JSON.stringify(viewport));
 assert.equal(result.portraitHeights.length,2);
 assert.ok(result.portraitHeights.every(h=>h>=80),'Héros vedettes mis en valeur');
 assert.equal(result.links,2);
 assert.equal(result.horizontal,false,'Invocation sans débordement horizontal');
 assert.deepEqual(result.clipped,[],'Commandes de tirage non rognées');
}
const browser=await chromium.launch({headless:true});
try {
 for(const viewport of [{width:360,height:640},{width:390,height:844},{width:768,height:1024},{width:1366,height:768}]){
  const context=await browser.newContext({viewport});
  await context.addInitScript(()=>{if(!localStorage.getItem('dumpling-legends.profile.v1'))localStorage.setItem('dumpling-legends.profile.v1',JSON.stringify({name:'Test',coins:10000,gems:300,owned:{bao:1,miso:1,nori:1,suki:1,yuzu:1},team:['bao','miso','nori','suki','yuzu']}));});
  const page=await context.newPage();const errors=[],failed=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(baseURL))failed.push(r.url());});await page.goto(classicURL);
  await page.locator('#title-screen [data-dialog="settings"]').click();await page.locator('#setting-mode').selectOption('manual');await page.locator('#setting-speed').selectOption('4');await page.locator('#setting-fullscreen').uncheck();await page.locator('#setting-motion').check();await page.locator('#settings-close').click();
  await capture(page,viewport,'01-titre');
  await page.locator('#play').click();await page.locator('#village-screen').waitFor({state:'visible'});
  await capture(page,viewport,'02-village');
  const village=page.locator('#village-screen');
  await assertVillageComposition(village,viewport);
  const layout=await village.evaluate(el=>{const frame=document.getElementById('game').getBoundingClientRect();return [...el.querySelectorAll('.activities .tile,.shortcuts button'),...document.querySelectorAll('#global-nav .nav-btn')].map(button=>{const rect=button.getBoundingClientRect();return {label:button.textContent,visible:rect.width>0&&rect.height>0&&rect.left>=frame.left-1&&rect.right<=frame.right+1&&rect.top>=frame.top-1&&rect.bottom<=frame.bottom+1};});});
  assert.equal(layout.length,12,'Toutes les commandes du village');
  for(const [name,height] of [['campaign',339],['dungeons',338],['raids',343]]){
    const tile=village.locator('.tile[data-dialog="'+(name==='raids'?'raid':name)+'"]');
    assert.match(await tile.evaluate(el=>getComputedStyle(el).backgroundImage),new RegExp('village-'+name+'-hd\\.webp'));
    const size=await page.evaluate(async name=>{const img=new Image();img.src='assets/ui/village-'+name+'-hd.webp';await img.decode();return [img.naturalWidth,img.naturalHeight];},name);
    assert.deepEqual(size,[1536,height],'Dimensions HD de '+name);
  }
  assert.match(await village.locator('.village-world').evaluate(el=>getComputedStyle(el).backgroundImage),/village-hd\.webp/,'Décor HD du village');
  const villageArt=await page.evaluate(async()=>{const img=new Image();img.src='assets/ui/village-hd.webp';await img.decode();return [img.naturalWidth,img.naturalHeight];});
  assert.deepEqual(villageArt,[1672,941],'Dimensions originales du décor HD');
  for(const item of layout)assert.ok(item.visible,'Commande visible : '+item.label);
  for(const name of ['campaign','dungeons','raid'])assert.match(await village.locator('.tile[data-dialog="'+name+'"]').evaluate(el=>getComputedStyle(el).backgroundImage),/village-.*\.svg/,'Illustration de '+name);

  const nav=page.locator('#global-nav');
  const assertNav=async current=>{
    await nav.waitFor({state:'visible'});
    assert.equal(await nav.locator('button').count(),5);
    assert.equal(await nav.locator('[aria-current="page"]').count(),1);
    assert.equal(await nav.locator('[aria-current="page"]').evaluate(el=>el.dataset.dialog||'home'),current);
    const separated=await nav.evaluate(el=>{const r=el.getBoundingClientRect(),screen=[...document.querySelectorAll('#game > .screen')].find(s=>!s.hidden);return !!screen&&screen.getBoundingClientRect().bottom<=r.top+1&&r.bottom<=document.getElementById('game').getBoundingClientRect().bottom+1;});
    assert.ok(separated,'Navigation séparée du contenu');
  };
  await assertNav('home');
  await nav.locator('[data-dialog="heroes"]').click();await page.locator('#collection-view').waitFor({state:'visible'});await assertNav('heroes');
  await nav.locator('[data-dialog="inventory"]').click();await page.locator('#inventory-view').waitFor({state:'visible'});await assertNav('inventory');
  await nav.locator('[data-dialog="summon"]').click();await assertNav('summon');
  await nav.locator('#village-home').click();await village.waitFor({state:'visible'});await assertNav('home');
  await page.locator('[data-dialog="summon"]').click();
  const summon=page.locator('#summon-view');await summon.waitFor({state:'visible'});
  await assertInvocationComposition(summon,viewport);
  assert.equal(await summon.locator('.banner-heroes .hero-card').count(),2,'Deux héros vedettes');
  assert.match(await summon.locator('.banner').evaluate(el=>getComputedStyle(el).backgroundImage),/summon-sanctuary\.svg/);
  const loaded=await page.evaluate(async()=>{const image=new Image();image.src='assets/ui/summon-sanctuary.svg';await image.decode();return image.naturalWidth>0;});
  assert.ok(loaded,'Illustration du sanctuaire chargée');
  assert.match(await summon.locator('.banner').evaluate(el=>getComputedStyle(el).backgroundImage),/summon-sanctuary-hd\.webp/);
  const sanctuarySize=await page.evaluate(async()=>{const image=new Image();image.src='assets/ui/summon-sanctuary-hd.webp';await image.decode();return [image.naturalWidth,image.naturalHeight];});
  assert.deepEqual(sanctuarySize,[1448,1086],'Dimensions du sanctuaire HD');
  await page.waitForFunction(()=>[...document.querySelectorAll('#banner-heroes svg[data-hero-art]')].every(el=>el.dataset.hdReady==='true'));await capture(page,viewport,'03-invocation');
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
  const hdIds=["bao","miso","nori","suki","yuzu","mochi","sakura","raijin","kumo","haku","akari","tsuki"];
  await page.waitForFunction(ids=>ids.every(id=>document.querySelector('#collection-grid svg[data-hero-art="'+id+'"][data-hd-ready="true"]')),hdIds);
  assert.equal(await page.locator('#collection-grid svg[data-hd-ready="true"]').count(),12,'Douze sprites HD chargés');
  for(const id of hdIds){
    const hero=page.locator('#collection-grid svg[data-hero-art="'+id+'"]');
    assert.equal(await hero.locator('image').getAttribute('href'),'assets/heroes/'+id+'.webp');
    assert.equal(await hero.locator('[data-art-fallback]').getAttribute('visibility'),'hidden');
    const size=await page.evaluate(async id=>{const img=new Image();img.src='assets/heroes/'+id+'.webp';await img.decode();return [img.naturalWidth,img.naturalHeight];},id);
    assert.deepEqual(size,[512,512],'Dimensions du héros '+id);
  }
  for(const id of ['akari','tsuki'])assert.equal(await page.locator('#collection-grid svg[data-hero-art="'+id+'"][data-hd-ready="true"] image').count(),1,'Sprite SSR HD '+id);
  assert.equal(portraits.filter(p=>p.locked).length,7,'Héros non découverts masqués');
  await page.locator('#collection-grid .hero-card-action').first().click();await page.locator('#hero-view').waitFor({state:'visible'});
  assert.equal(await page.locator('#hero-detail svg[data-hero-art]').count(),1,'Portrait dans la fiche');
  await page.waitForFunction(()=>document.querySelector('#hero-detail svg[data-hero-art]')?.dataset.hdReady==='true');
  const fiche=await page.locator('#hero-detail').evaluate(el=>({portrait:el.querySelector('svg[data-hero-art]').getBoundingClientRect().height,stats:el.querySelectorAll('.hero-stats>div').length,power:el.querySelector('.hero-stats>div:last-child small').textContent,equipment:el.querySelectorAll('.equipment-slot').length,skills:el.querySelectorAll('.hero-skills h4').length,overflow:el.scrollWidth>el.clientWidth+1,buttons:[...el.querySelectorAll('button')].every(b=>b.getBoundingClientRect().height>=43)}));
  assert.ok(fiche.portrait>=150,'Portrait principal agrandi');assert.equal(fiche.stats,5);assert.equal(fiche.power,'Puissance');assert.equal(fiche.equipment,3);assert.equal(fiche.skills,2);assert.equal(fiche.overflow,false);assert.ok(fiche.buttons,'Commandes tactiles de la fiche');
  await capture(page,viewport,'04b-fiche-heros');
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
  const composition=await page.locator('#collection-grid').evaluate(el=>({cards:[...el.querySelectorAll('.hero-card')].map(c=>{const p=c.querySelector('svg[data-hero-art]');return {height:p.getBoundingClientRect().height,locked:c.classList.contains('locked-hero'),filter:getComputedStyle(p).filter};}),overflow:el.scrollWidth>el.clientWidth+1}));
  assert.ok(composition.cards.every(c=>c.height>=70),'Portraits de collection agrandis');
  assert.ok(composition.cards.filter(c=>c.locked).every(c=>c.filter.includes('brightness(0.18)')),'Silhouettes non découvertes préservées');
  assert.equal(composition.overflow,false);
  await capture(page,viewport,'04-collection');
  await page.locator('#open-team').click();
  const team=page.locator('#team-view');await team.waitFor({state:'visible'});
  assert.equal(await team.locator('.team-slot').count(),5,'Cinq positions');
  assert.equal(await team.locator('.team-slot svg[data-hero-art]').count(),5);
  assert.ok(await team.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Équipe sans débordement horizontal');
  await capture(page,viewport,'05-equipe');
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
    assert.match(await dungeon.locator('.adventure-banner').evaluate(el=>getComputedStyle(el).backgroundImage),new RegExp('adventure-'+area+'-illustration\\.webp'));
    assert.equal(await dungeon.locator('.campaign-stage').count(),5);
  }
  assert.ok(await dungeon.locator('.campaign-content').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await capture(page,viewport,'06-donjon');
  await page.locator('#dungeon-back').click();await village.waitFor({state:'visible'});
  await page.locator('[data-dialog="raid"]').click();
  const raid=page.locator('#raid-screen');await raid.waitFor({state:'visible'});
  assert.equal(await raid.locator('svg[data-raid-art]').count(),3,'Trois boss illustrés');
  await page.waitForFunction(()=>{const icons=[...document.querySelectorAll('#raid-list svg[data-raid-art]')];return icons.length===3&&icons.every(el=>el.getAttribute('data-raid-hd-ready')==='true'&&el.querySelector('[data-art-fallback]').getAttribute('visibility')==='hidden');});
  for(const id of ['oni','turtle','moon-dragon']){
    const portrait=raid.locator('svg[data-raid-art="'+id+'"]');
    assert.equal(await portrait.locator('image').getAttribute('href'),'assets/raids/'+id+'.webp');
    const size=await page.evaluate(async id=>{const img=new Image();img.src='assets/raids/'+id+'.webp';await img.decode();return [img.naturalWidth,img.naturalHeight];},id);
    assert.deepEqual(size,[512,512],'Dimensions HD du colosse '+id);
    const combatPortrait=await page.evaluate(id=>new Promise((resolve,reject)=>{
      const svg=createRaidPortrait({id:'raid-'+id});
      const image=svg.querySelector('image');
      if(!image){reject(Error('Sprite de combat absent'));return;}
      const done=()=>{const result=svg.getAttribute('data-raid-hd-ready')==='true';svg.remove();resolve(result);};
      image.addEventListener('load',done,{once:true});image.addEventListener('error',done,{once:true});
      svg.style.position='absolute';svg.style.visibility='hidden';document.body.append(svg);
      if(svg.hasAttribute('data-raid-hd-ready'))done();
    }),id);
    assert.ok(combatPortrait,'Sprite HD pour identifiant de combat '+id);
  }
  for(const id of ['oni','turtle','moon-dragon']){
    await raid.locator('.raid-card[data-area="'+id+'"]').click();
    assert.equal(await raid.locator('.raid-card[aria-pressed="true"]').getAttribute('data-area'),id);
    assert.equal(await raid.locator('.campaign-stage').count(),3);
  }
  await capture(page,viewport,'07-raid');
  await page.locator('#raid-back').click();await village.waitFor({state:'visible'});
  await page.locator('[data-dialog="campaign"]').click();
  const campaignView=page.locator('#campaign-screen');await campaignView.waitFor({state:'visible'});
  assert.equal(await campaignView.getAttribute('data-area'),'lanterns');
  assert.match(await campaignView.locator('.adventure-banner').evaluate(el=>getComputedStyle(el).backgroundImage),/adventure-lanterns\.svg/);
  assert.equal(await campaignView.locator('#campaign-levels .campaign-stage').count(),10);
  assert.ok(await campaignView.locator('.campaign-content').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await capture(page,viewport,'08-campagne');
  const decoded=await page.evaluate(async()=>{for(const area of ['lanterns','mist','celestial','forge','jade','moon','treasure']){const img=new Image();img.src='assets/ui/adventure-'+area+'.svg';await img.decode();if(!img.naturalWidth)return false;}return true;});
  assert.ok(decoded,'Sept décors chargés');
  const adventureSizes=[["lanterns",1536,338],["mist",1536,336],["celestial",1536,346],["forge",768,512],["jade",768,512],["moon",768,512],["treasure",768,512]];
  for(const [id,w,h] of adventureSizes){
    const size=await page.evaluate(async id=>{const img=new Image();img.src='assets/ui/adventure-'+id+'-illustration.webp';await img.decode();return [img.naturalWidth,img.naturalHeight];},id);
    assert.deepEqual(size,[w,h],'Dimensions du paysage '+id);
  }
  assert.match(await campaignView.locator('.adventure-banner').evaluate(el=>getComputedStyle(el).backgroundImage),/adventure-lanterns-illustration\.webp/);
  await page.locator('#campaign-enter').click();assert.equal(await page.locator('#battle-mode').inputValue(),'manual');assert.equal(await page.locator('#battle-screen').getAttribute('data-area'),'lanterns');
  assert.match(await page.locator('.battle-brief').evaluate(el=>getComputedStyle(el).backgroundImage),/adventure-lanterns\.svg/);
  await page.locator('#battle-start').click();
  assert.match(await page.locator('.battle-arena').evaluate(el=>getComputedStyle(el).backgroundImage),/adventure-lanterns\.svg/);
  assert.match(await page.locator('.battle-arena').evaluate(el=>getComputedStyle(el).backgroundImage),/adventure-lanterns-illustration\.webp/);
  assert.equal(await page.locator('#battle-allies .battle-unit').count(),5);
  // Vérifie les portraits à partir des véritables adversaires des trois chapitres.
  const campaignBosses=await page.evaluate(async()=>{
    const bt=createBattleEngine(),cs=createCampaign(bt,createSummonEngine().normalize);
    const results=[];
    for(const level of [10,20,30]){
      const hero=cs.enemies(level)[0],svg=sprite(hero),image=svg.querySelector('image');
      if(!image)throw Error('Portrait absent : '+hero.id);
      const ready=new Promise((resolve,reject)=>{
        image.addEventListener('load',resolve,{once:true});
        image.addEventListener('error',()=>reject(Error('Portrait illisible : '+hero.id)),{once:true});
      });
      svg.style.position='absolute';svg.style.visibility='hidden';document.body.append(svg);
      try{
        if(svg.getAttribute('data-enemy-hd-ready')!=='true')await ready;
        const img=new Image();img.src=image.getAttribute('href');await img.decode();
        results.push([hero.id,svg.getAttribute('data-campaign-boss-art'),image.getAttribute('href'),svg.getAttribute('data-enemy-hd-ready'),svg.querySelector('[data-art-fallback]').getAttribute('visibility'),img.naturalWidth,img.naturalHeight]);
      }finally{svg.remove();}
    }
    return results;
  });
  assert.deepEqual(campaignBosses,[10,20,30].map(level=>['boss'+level,'boss'+level,'assets/enemies/boss'+level+'.webp','true','hidden',512,512]),'Trois boss de campagne HD raccordés au moteur');
  await page.waitForFunction(()=>{const foes=[...document.querySelectorAll('#battle-enemies .battle-unit svg')];return foes.length>0&&foes.every(s=>s.getAttribute('data-enemy-hd-ready')==='true'&&s.querySelector('[data-art-fallback]').getAttribute('visibility')==='hidden');});
  for(const id of ['bandit','wisp','scout','shade','herbalist']){
    const size=await page.evaluate(async id=>{const img=new Image();img.src='assets/enemies/'+id+'.webp';await img.decode();return [img.naturalWidth,img.naturalHeight];},id);
    assert.deepEqual(size,[512,512],'Dimensions HD de '+id);
  }
  assert.ok(await page.locator('.battle-arena').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Arène sans débordement horizontal');
  const scene=await page.locator('.battle-arena').evaluate(arena=>{
    const units=[...arena.querySelectorAll('.battle-unit')];
    return {count:units.length,dimensions:units.map(c=>{const s=c.querySelector('svg'),r=s.getBoundingClientRect();return [r.width,r.height,getComputedStyle(c).backgroundImage,getComputedStyle(c).backgroundColor]}),portraits:units.every(c=>{
      const portrait=c.querySelector('.battle-portrait'),svg=portrait?.querySelector('svg');
      if(!svg)return false;
      const r=svg.getBoundingClientRect(),box=portrait.getBoundingClientRect();
      return r.width>0&&r.height>0&&Math.abs(r.width-r.height)<=2&&r.width<=box.width+1&&getComputedStyle(portrait,'::after').content!=='none';
    }),transparent:units.filter(c=>!c.classList.contains('selected-target')).every(c=>getComputedStyle(c).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(c).backgroundImage==='none'),
    meters:units.every(c=>c.querySelector('[aria-label="Points de vie"]')&&c.querySelector('[aria-label="Énergie"]')),
    targets:[...arena.querySelectorAll('.battle-target')].filter(b=>!b.hidden).every(b=>b.getBoundingClientRect().height>=44)};
  });
  assert.ok(scene.count>=6&&scene.portraits&&scene.transparent&&scene.meters&&scene.targets,'Scène immersive : sprites carrés, ombres, transparence, jauges et cibles tactiles — '+JSON.stringify({viewport,...scene}));
  const combatLayout=await page.locator('#battle-live').evaluate(live=>{
    const manual=live.querySelector('#manual-controls'),arena=live.querySelector('.battle-arena'),nav=document.querySelector('#global-nav');
    const m=manual.getBoundingClientRect(),a=arena.getBoundingClientRect(),n=nav.getBoundingClientRect();
    const confirm=manual.querySelector('#manual-confirm').getBoundingClientRect();
    const allies=live.querySelector('#battle-allies').getBoundingClientRect(),enemies=live.querySelector('#battle-enemies').getBoundingClientRect();
    return {visible:m.height>0&&confirm.bottom<=n.top+1&&a.bottom<=m.top+1,scroll:getComputedStyle(arena).overflowY,sideBySide:allies.right<=enemies.left+1};
  });
  assert.ok(combatLayout.visible&&combatLayout.scroll==='auto','Commandes manuelles visibles sans chevaucher la scène ni la navigation — '+JSON.stringify({viewport,...combatLayout}));
  if(viewport.width>=900)assert.ok(combatLayout.sideBySide,'Camps face à face sur ordinateur');
  const stageHud=await page.locator('#battle-live').evaluate(live=>{
    const roster=live.querySelector('#battle-roster'),tiles=[...roster.querySelectorAll('[data-roster-unit]')];
    const r=roster.getBoundingClientRect(),a=live.querySelector('.battle-arena').getBoundingClientRect();
    const nav=document.querySelector('#global-nav').getBoundingClientRect();
    const allies=live.querySelector('#battle-allies').getBoundingClientRect(),enemies=live.querySelector('#battle-enemies').getBoundingClientRect();
    return {count:tiles.length,match:tiles.every(t=>{const u=battle.units.find(x=>x.key===t.dataset.rosterUnit),actor=battleEngine.awaiting(battle);return u&&+t.querySelector('.hp').getAttribute('aria-valuenow')===u.hp&&+t.querySelector('.energy').getAttribute('aria-valuenow')===u.energy&&t.disabled===!(actor?.key===u.key&&u.energy>=100&&!battlePaused&&!battle.auto)}),
    visible:r.height>0&&r.top>=a.bottom-1&&r.bottom<=nav.top+1&&roster.scrollWidth<=roster.clientWidth+1,opposed:allies.right<=enemies.left+1};
  });
  assert.ok(stageHud.count===5&&stageHud.match&&stageHud.visible&&stageHud.opposed,'HUD réel et formations face à face — '+JSON.stringify({viewport,...stageHud}));
  const depth=await page.locator('.battle-arena').evaluate(arena=>{
    const ground=arena.querySelector('.arena-ground'),floor=ground.querySelector('.arena-floor'),near=ground.querySelector('.arena-foreground'),far=arena.querySelector('.arena-distance');
    const g=ground.getBoundingClientRect(),a=arena.querySelector('#battle-allies').getBoundingClientRect(),e=arena.querySelector('#battle-enemies').getBoundingClientRect();
    const feet=[...arena.querySelectorAll('.battle-portrait')].map(p=>p.getBoundingClientRect().bottom);
    return {visible:g.width>0&&g.height>0,under:g.left<=a.left+1&&g.right>=e.right-1&&g.top<=a.top+1&&g.bottom>=a.bottom-1,
      feet:feet.every(y=>y>=g.top+g.height*79/384-1&&y<=g.bottom+1),floor:getComputedStyle(floor).backgroundImage,near:getComputedStyle(near).backgroundImage,
      pointer:getComputedStyle(ground).pointerEvents,far:getComputedStyle(far,'::before').animationName};
  });
  assert.ok(depth.visible&&depth.under&&depth.feet&&depth.pointer==='none'&&depth.floor.includes('lanterns-floor.svg')&&depth.near.includes('lanterns-foreground.svg'),'Terrasse sous les combattants et plans indépendants — '+JSON.stringify({viewport,...depth}));
  for(const name of ['lanterns-floor.svg','lanterns-foreground.svg']){
    const response=await page.request.get(new URL('assets/arenas/'+name,page.url()).href);
    assert.ok(response.ok()&&(await response.text()).includes('Noctiloom Studio'),'Asset de terrasse disponible : '+name);
  }
  if(viewport.width===360){
    // Le parcours active déjà le réglage de mouvement réduit dans le jeu.
    // Isoler successivement les deux protections puis la pause, et rétablir l’état initial.
    const readFar=()=>page.locator('.arena-distance').evaluate(el=>{const s=getComputedStyle(el,'::before');return [s.animationName,s.animationPlayState];});
    assert.equal((await readFar())[0],'none','Mouvement réduit du jeu');
    const initialMotion=await page.evaluate(()=>document.documentElement.classList.contains('reduced-motion'));
    assert.equal(initialMotion,true);
    await page.evaluate(()=>document.documentElement.classList.remove('reduced-motion'));
    try{
      await page.emulateMedia({reducedMotion:'reduce'});
      assert.equal((await readFar())[0],'none','Mouvement réduit système');
      assert.equal(await page.locator('.arena-foreground').evaluate(el=>getComputedStyle(el).animationName),'none');
      await page.emulateMedia({reducedMotion:'no-preference'});
      assert.deepEqual(await readFar(),['dl-distance-drift','running']);
      await page.locator('#battle-pause').click();
      assert.equal(await page.locator('#battle-pause').getAttribute('aria-pressed'),'true');
      assert.deepEqual(await readFar(),['dl-distance-drift','paused']);
      assert.equal(await page.locator('.arena-foreground').evaluate(el=>getComputedStyle(el).animationPlayState),'paused');
      await page.locator('#battle-pause').click();
      assert.deepEqual(await readFar(),['dl-distance-drift','running']);
    }finally{
      await page.emulateMedia({reducedMotion:'no-preference'});
      await page.evaluate(v=>document.documentElement.classList.toggle('reduced-motion',v),initialMotion);
    }
  }
  const viewportStage=await page.locator('.battle-arena').evaluate(arena=>{
    const a=arena.getBoundingClientRect(),portraits=[...arena.querySelectorAll('.battle-portrait svg')].map(e=>e.getBoundingClientRect());
    const b=arena.querySelector('.arena-distance').getBoundingClientRect();
    return {allVisible:portraits.every(r=>r.top>=a.top-1&&r.bottom<=a.bottom+1),fullWidth:b.left<=a.left+2&&b.right>=a.right-2,dimensions:[a.height,arena.scrollHeight]};
  });
  assert.ok(viewportStage.allVisible&&viewportStage.fullWidth,'Tous les sprites visibles, lointain plein cadre — '+JSON.stringify({viewport,...viewportStage}));
  await capture(page,viewport,'09-combat');
  await page.locator('#manual-actor').waitFor({state:'visible'});await page.locator('#battle-enemies .battle-target:visible').first().waitFor({state:'visible'});const turn=await page.locator('#battle-turn').textContent();await assertNav('home');page.once('dialog',d=>d.dismiss());await nav.locator('[data-dialog="heroes"]').click();assert.ok(await page.locator('#battle-live').isVisible(),'Refus d’abandon : combat conservé');await page.waitForTimeout(800);assert.equal(await page.locator('#battle-turn').textContent(),turn,'Attente du choix');
  // Fixture UI temporaire : aucune action de combat ni sauvegarde, énergie rétablie avant le test réel.
  if(viewport.width===360){
    const originalEnergy=await page.evaluate(()=>{const u=battleEngine.awaiting(battle);const e=u.energy;u.energy=100;renderBattle();return e;});
    await page.locator('#battle-roster .combat-roster-hero:not(:disabled)').click();
    assert.equal(await page.locator('#manual-skill').getAttribute('aria-pressed'),'true','Le portrait prêt sélectionne la compétence existante');
    await page.evaluate(e=>{battleEngine.awaiting(battle).energy=e;chooseAction('attack');},originalEnergy);
  }
  await page.locator('#battle-enemies .battle-target:visible').first().click();await page.locator('#manual-confirm').click();
  await page.locator('.battle-effect.is-visible').waitFor({state:'attached'});
  assert.equal(await page.locator('.battle-effect.is-visible').count(),1,'Un retour visuel du dernier tour');
  assert.ok(await page.locator('.battle-effect.is-visible').textContent(),'Valeur de l’impact');
  const fxCheck=await page.evaluate(()=>{
    const live=document.getElementById('battle-live'),card=live.querySelector('.battle-unit[data-impact]');
    const root=document.documentElement;
    if(!card)return null;
    const reduced=getComputedStyle(card,'::before').animationName;
    const duration=live.style.getPropertyValue('--battle-fx-time');
    const before=card.dataset.fx,turn=visualTurn;
    renderBattle();
    const stable=visualTurn===turn&&card.dataset.fx===before;
    root.classList.remove('reduced-motion');
    let normal;
    try{normal=getComputedStyle(card,'::before').animationName;}finally{root.classList.add('reduced-motion');}
    return {element:before,kind:card.dataset.impact,reduced,normal,duration,stable,systemReduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
  });
  assert.ok(fxCheck&&['fire','water','nature','lightning','ice','wind','earth','moon','shadow'].includes(fxCheck.element),'Effet élémentaire du véritable attaquant');
  assert.ok(['hit','skill','heal','shield'].includes(fxCheck.kind));
  assert.equal(fxCheck.reduced,'none','Réduction des animations appliquée');
  if(!fxCheck.systemReduced)assert.match(fxCheck.normal,/^fx-(pixel-burst|ward|restore)$/,'Animation normale disponible');
  assert.equal(fxCheck.duration,'90ms','Effet synchronisé avec la vitesse ×4');
  assert.ok(fxCheck.stable,'Un seul effet par tour, y compris après un nouveau rendu');
  await capture(page,viewport,'10-impact');
  await page.locator('#battle-auto').click();await page.locator('#battle-result').waitFor({state:'visible',timeout:30000});assert.equal(await page.locator('#battle-result-title').textContent(),'Victoire !');assert.equal(await page.locator('#battle-result').getAttribute('data-outcome'),'victory');assert.equal(await page.locator('#battle-result .result-emblem').textContent(),'✦');
  await assertNav('home');
  await page.locator('#battle-village').click();
  await capture(page,viewport,'11-victoire');await page.locator('#campaign-back').click();await page.locator('[data-dialog="inventory"]').click();const inventory=page.locator('#inventory-view');
  await inventory.waitFor({state:'visible'});
  assert.ok(await inventory.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Inventaire sans débordement horizontal');
  assert.ok(await page.locator('#inventory-grid svg[data-equipment-art]').count()>=3,'Icônes des objets possédés');
  const equipmentIds=["bamboo-blade","iron-blade","celestial-sword","oni-blade","linen-robe","mist-armor","dragon-armor","jade-shell","jade-charm","moon-pendant","star-talisman","eclipse-seal"];
  for(const id of equipmentIds){
    const size=await page.evaluate(async id=>{const img=new Image();img.src='assets/equipment/'+id+'.webp';await img.decode();return [img.naturalWidth,img.naturalHeight];},id);
    assert.deepEqual(size,[256,256],'Dimensions HD de '+id);
  }
  await page.waitForFunction(()=>{const icons=[...document.querySelectorAll('#inventory-grid svg[data-equipment-art]')];return icons.length>=3&&icons.every(el=>el.getAttribute('data-equipment-hd-ready')==='true'&&el.querySelector('[data-art-fallback]').getAttribute('visibility')==='hidden');});
  assert.equal(await page.locator('#inventory-grid svg[data-equipment-hd-ready="true"]').count(),await page.locator('#inventory-grid svg[data-equipment-art]').count(),'Icônes HD de l’inventaire');
  await capture(page,viewport,'12-inventaire');
  await page.locator('#inventory-filter').selectOption('weapon');
  assert.equal(await page.locator('#inventory-grid .equipment-card').count(),await page.locator('#inventory-grid .equipment-badge').filter({hasText:'Arme'}).count(),'Filtre armes');
  await page.locator('#inventory-filter').selectOption('all');
  await page.locator('#inventory-forge').click();
  const forge=page.locator('#forge-view');await forge.waitFor({state:'visible'});
  assert.ok(await forge.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Forge sans débordement horizontal');
  const forgeCards=await page.locator('#forge-list .forge-card').count();
  assert.ok(forgeCards>=3);
  assert.equal(await page.locator('#forge-list svg[data-equipment-art]').count(),forgeCards);
  await page.waitForFunction(()=>{const icons=[...document.querySelectorAll('#forge-list svg[data-equipment-art]')];return icons.length>=3&&icons.every(el=>el.getAttribute('data-equipment-hd-ready')==='true');});
  assert.equal(await page.locator('#forge-list svg[data-equipment-hd-ready="true"]').count(),forgeCards,'Icônes HD de la forge');
  await capture(page,viewport,'13-forge');
  assert.equal(await page.locator('#forge-list .forge-level span').count(),forgeCards*5);
  await page.locator('#forge-list button:not(:disabled)').first().click();await page.locator('#forge-status').getByText('Modification enregistrée.').waitFor();await page.locator('#gacha-back').click();await page.locator('[data-dialog="quests"]').click();await page.locator('#missions-daily').click();assert.equal(await page.locator('#missions-daily').isDisabled(),true);
  await nav.locator('[data-dialog="menu"]').click();await page.locator('#back-title').click();await nav.waitFor({state:'hidden'});
  await page.reload();await page.locator('#title-screen [data-dialog="settings"]').click();assert.equal(await page.locator('#setting-mode').inputValue(),'manual');assert.equal(await page.locator('#setting-speed').inputValue(),'4');assert.equal(await page.locator('#setting-fullscreen').isChecked(),false);
  const original=await page.evaluate(()=>JSON.parse(localStorage.getItem('dumpling-legends.profile.v1')));const download=page.waitForEvent('download');await page.locator('#save-export').click();const exported=await download;assert.match(exported.suggestedFilename(),/dumpling-legends-sauvegarde.*\.json$/);
  await page.locator('#save-file').setInputFiles({name:'invalide.json',mimeType:'application/json',buffer:Buffer.from('{}')});await page.locator('#save-preview').getByText(/invalides/).waitFor();assert.equal(await page.locator('#save-import').isDisabled(),true);
  await page.locator('#save-file').setInputFiles({name:'progression.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...original,name:'Import test'}))});await page.locator('#save-preview').getByText(/Sauvegarde valide/).waitFor();page.once('dialog',d=>d.dismiss());await page.locator('#save-import').click();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('dumpling-legends.profile.v1')).name),original.name);
  page.once('dialog',d=>d.accept());await page.locator('#save-import').click();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('dumpling-legends.profile.v1')).name),'Import test');page.once('dialog',d=>d.accept());await page.locator('#save-restore').click();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('dumpling-legends.profile.v1')).name),original.name);
  assert.deepEqual(errors,[],'Exceptions JavaScript');assert.deepEqual(failed,[],'Ressources HTTP manquantes');await context.close();console.log('Parcours Chromium',viewport,'OK');
 }
 // Contrôles de navigation aux formats extrêmes, sans simuler de progression.
 for(const viewport of [{width:320,height:568},{width:844,height:390},{width:1920,height:1080}]){
  const context=await browser.newContext({viewport});
  const page=await context.newPage();const errors=[];const failed=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(baseURL))failed.push(r.url());});
  await page.goto(classicURL);
  await page.locator('#title-screen [data-dialog="settings"]').click();
  await page.locator('#setting-fullscreen').uncheck();
  await page.locator('#settings-close').click();
  await page.locator('#play').click();
  const village=page.locator('#village-screen');await village.waitFor({state:'visible'});
  await assertVillageComposition(village,viewport);
  const controls=await village.evaluate(el=>{const frame=document.getElementById('game').getBoundingClientRect();return [...el.querySelectorAll('.activities .tile,.shortcuts button'),...document.querySelectorAll('#global-nav .nav-btn')].map(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.height>0&&r.left>=frame.left-1&&r.right<=frame.right+1&&r.top>=frame.top-1&&r.bottom<=frame.bottom+1;});});
  assert.equal(controls.length,12);assert.ok(controls.every(Boolean),'Village visible : '+JSON.stringify(viewport));
  for(const [entry,view,back,action] of [
   ['summon','#summon-view','#gacha-back','#open-collection'],
   ['heroes','#collection-view','#gacha-back','#open-team'],
   ['inventory','#inventory-view','#gacha-back','#inventory-forge'],
   ['quests','#missions-view','#gacha-back','#missions-daily'],
   ['campaign','#campaign-screen','#campaign-back','#campaign-enter'],
   ['dungeons','#dungeon-screen','#dungeon-back','#dungeon-enter'],
   ['raid','#raid-screen','#raid-back','#raid-enter']
  ]){
   await page.locator('[data-dialog="'+entry+'"]').click();
   const screen=page.locator(view);await screen.waitFor({state:'visible'});
   assert.ok(await page.locator('#global-nav').isVisible(),'Menu permanent : '+entry);
   assert.ok(await page.locator('#global-nav').evaluate(el=>{const s=[...document.querySelectorAll('#game > .screen')].find(s=>!s.hidden);return s.getBoundingClientRect().bottom<=el.getBoundingClientRect().top+1;}),'Menu sans superposition');
   const panel=screen.locator('.campaign-content');const target=(await panel.count())?panel:screen;
   assert.ok(await target.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Débordement : '+entry+' '+JSON.stringify(viewport));
   await page.locator(action).scrollIntoViewIfNeeded();
   assert.ok(await page.locator(action).isVisible(),'Commande accessible : '+entry);
   await page.locator(back).click();await village.waitFor({state:'visible'});
  }
  assert.deepEqual(errors,[],'Exceptions JavaScript aux formats extrêmes');
  assert.deepEqual(failed,[],'Ressources HTTP manquantes');
  await context.close();console.log('Navigation responsive',viewport,'OK');
 }
 // Audit des secours, dans un contexte vierge sans modification de progression.
 // Tirage réel dans un contexte jetable, sans toucher à la progression des parcours principaux.
 const summonContext=await browser.newContext({viewport:{width:390,height:844}});
 const summonPage=await summonContext.newPage();const summonErrors=[];
 summonPage.on('pageerror',e=>summonErrors.push(e.message));
 await summonPage.goto(classicURL);
 await summonPage.locator('#title-screen [data-dialog="settings"]').click();
 await summonPage.locator('#setting-fullscreen').uncheck();
 await summonPage.locator('#setting-motion').check();
 await summonPage.locator('#settings-close').click();
 await summonPage.locator('#play').click();
 await summonPage.locator('#global-nav [data-dialog="summon"]').click();
 await summonPage.locator('#summon-view').waitFor({state:'visible'});
 const initialGems=await summonPage.locator('#gacha-gems').textContent();
 assert.equal(Number(initialGems.replace(/\s/g,'')),300,'Cristaux initiaux');
 await summonPage.locator('#summon-ten').click();
 await summonPage.locator('#result-view').waitFor({state:'visible'});
 assert.equal(await summonPage.locator('#result-grid .hero-card').count(),10,'Dix résultats');
 assert.equal(await summonPage.locator('#gacha-gems').textContent(),'0','Coût du tirage inchangé');
 await summonPage.waitForFunction(()=>[...document.querySelectorAll('#result-grid svg[data-hero-art]')].every(el=>el.dataset.hdReady==='true'));
 assert.ok(await summonPage.locator('#result-view').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Résultats sans débordement horizontal');
 await capture(summonPage,{width:390,height:844},'14-resultats-invocation');
 await summonPage.locator('#result-back').click();
 assert.ok(await summonPage.locator('#summon-ten').isDisabled(),'Tirage indisponible sans cristaux');
 assert.deepEqual(summonErrors,[]);
 await summonContext.close();
 console.log('Tirage réel et résultats OK');
 // Parcours d'un nouveau joueur : une invocation, sa formation, puis la collection.
 const onboardingContext=await browser.newContext({viewport:{width:320,height:640}});
 try{
  const p=await onboardingContext.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(classicURL);
  await p.locator('#title-screen [data-dialog="settings"]').click();
  await p.locator('#setting-fullscreen').uncheck();
  await p.locator('#setting-motion').check();
  await p.locator('#settings-close').click();
  await p.locator('#play').click();
  await p.locator('#global-nav [data-dialog="summon"]').click();
  await p.locator('#summon-one').click();
  await p.locator('#result-view').waitFor({state:'visible'});
  assert.equal(await p.locator('#result-grid .hero-card').count(),1);
  assert.equal(await p.locator('#result-grid .new-hero').count(),1,'Premier héros découvert');
  const id=await p.locator('#result-grid svg[data-hero-art]').getAttribute('data-hero-art');
  assert.ok(id,'Identifiant du héros réellement tiré');
  assert.equal(await p.locator('#gacha-gems').textContent(),'270','Coût du tirage simple');
  const action=p.locator('#result-team');
  assert.ok(await action.evaluate(el=>{const r=el.getBoundingClientRect();return r.height>=44&&r.width>0;}),'Action tactile de composition');
  await action.click();
  const team=p.locator('#team-view');await team.waitFor({state:'visible'});
  const reserve=team.locator('#team-pool .hero-card').filter({has:p.locator('svg[data-hero-art="'+id+'"]')});
  assert.equal(await reserve.count(),1,'Héros invoqué disponible dans la réserve');
  assert.ok(await p.locator('#team-campaign').isDisabled(),'Campagne inaccessible depuis une formation vide');
  assert.ok(await p.locator('#team-campaign-hint').isVisible(),'Explication de la formation vide');
  await reserve.getByRole('button',{name:'Ajouter',exact:true}).click();
  assert.equal(await team.locator('#team-slots svg[data-hero-art="'+id+'"]').count(),1,'Héros ajouté à la formation');
  assert.equal(await team.locator('#team-pool svg[data-hero-art="'+id+'"]').count(),0,'Pas de doublon dans la réserve');
  assert.ok(await p.locator('#team-campaign').isEnabled(),'Accès à la campagne après recrutement');
  assert.ok(await p.locator('#team-campaign-hint').isHidden(),'Explication masquée quand la formation est prête');
  await capture(p,{width:320,height:640},'15-premiere-equipe');
  await p.locator('#team-return').click();
  await p.locator('#collection-view').waitFor({state:'visible'});
  const collected=p.locator('#collection-grid .hero-card').filter({has:p.locator('svg[data-hero-art="'+id+'"]')});
  assert.equal(await collected.locator('.team-tag').textContent(),'Dans l’équipe');
  await p.reload();
  await p.locator('#play').click();
  await p.locator('#global-nav [data-dialog="heroes"]').click();
  await p.locator('#open-team').click();
  assert.equal(await p.locator('#team-slots svg[data-hero-art="'+id+'"]').count(),1,'Formation conservée après rechargement');
  // Former une équipe complète par les commandes normales, avec des tirages
  // reproductibles uniquement dans ce contexte de test jetable.
  await p.locator('#global-nav [data-dialog="summon"]').click();
  await p.locator('#daily-claim').click();
  await p.evaluate(()=>{
   const values=Array.from({length:10},(_,i)=>[.9,(i%6+.5)/6]).flat();
   const original=Math.random;
   document.getElementById('summon-ten').addEventListener('click',()=>{
    Math.random=()=>values.shift()??original();
    queueMicrotask(()=>{Math.random=original;});
   },{capture:true,once:true});
  });
  await p.locator('#summon-ten').click();
  await p.locator('#result-view').waitFor({state:'visible'});
  await p.locator('#result-team').click();
  await p.locator('#auto-team').click();
  assert.equal(await p.locator('#team-slots svg[data-hero-art]').count(),5,'Formation complète issue des invocations');
  const snapshot=()=>p.evaluate(()=>({coins:profile.coins,gems:profile.gems,wins:profile.battleWins,stars:profile.campaign.clears[1]||0,items:Object.values(profile.inventory).reduce((a,b)=>a+b,0)}));
  const before=await snapshot();
  assert.equal(before.stars,0,'Aucune victoire initiale');
  await p.locator('#team-campaign').click();
  await p.locator('#campaign-screen').waitFor({state:'visible'});
  assert.match(await p.locator('#campaign-stage-name').textContent(),/^1-1/);
  assert.ok(await p.locator('#campaign-levels button').nth(1).isDisabled(),'Niveau suivant verrouillé avant victoire');
  await p.locator('#campaign-enter').click();
  assert.equal(await p.locator('#battle-preview .battle-unit').count(),5);
  await p.locator('#battle-mode').selectOption('auto');
  await p.locator('#battle-start').click();
  await p.locator('#battle-result').waitFor({state:'visible',timeout:30000});
  assert.equal(await p.locator('#battle-result-title').textContent(),'Victoire !');
  assert.match(await p.locator('#battle-result-text').textContent(),/212 pièces.*30 cristaux.*Première victoire.*Objet :/);
  const first=await snapshot();
  assert.deepEqual(first,{coins:before.coins+212,gems:before.gems+30,wins:before.wins+1,stars:3,items:before.items+1},'Récompense unique et progression de la première victoire');
  const rewards=p.locator('#battle-rewards');
  assert.ok(await rewards.isVisible(),'Gains visibles après enregistrement');
  assert.equal(await rewards.locator('#battle-rating').textContent(),'★★★');
  assert.equal(await rewards.locator('[data-reward=coins] strong').textContent(),'+212');
  assert.equal(await rewards.locator('[data-reward=gems] strong').textContent(),'+30');
  assert.equal(await rewards.locator('[data-reward=item] svg[data-equipment-art]').count(),1);
  await rewards.locator('svg[data-equipment-hd-ready="true"]').waitFor({state:'attached'});
  assert.equal(await rewards.locator('#battle-reward-caption').textContent(),'Première victoire !');
  assert.ok(await p.locator('#battle-result').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Gains sans débordement à 320 px');
  assert.ok(await p.locator('#battle-next').evaluate(el=>el.getBoundingClientRect().height>=44),'Action suivante tactile');
  await capture(p,{width:320,height:640},'16-premiere-victoire');
  await p.locator('#battle-replay').click();
  await p.locator('#battle-mode').selectOption('auto');
  await p.locator('#battle-start').click();
  await p.locator('#battle-result').waitFor({state:'visible',timeout:30000});
  assert.match(await p.locator('#battle-result-text').textContent(),/72 pièces.*Récompense de répétition.*Objet :/);
  assert.equal(await rewards.locator('[data-reward=coins] strong').textContent(),'+72');
  assert.equal(await rewards.locator('[data-reward=gems]').count(),0,'Pas de cristaux fictifs à la répétition');
  assert.equal(await rewards.locator('#battle-reward-caption').textContent(),'Récompense de répétition');
  // Le rendu vide ne doit laisser aucun gain précédent à l'écran.
  await p.evaluate(()=>renderBattleRewards(null));
  assert.ok(await rewards.isHidden());
  assert.equal(await rewards.locator('.battle-loot-card').count(),0);
  assert.ok(await p.locator('#battle-result-text').evaluate(el=>!el.classList.contains('reward-summary')));
  const repeat=await snapshot();
  assert.deepEqual(repeat,{coins:first.coins+72,gems:first.gems,wins:first.wins+1,stars:3,items:first.items+1},'Rejouer ne redonne pas le bonus de première victoire');
  await p.locator('#battle-next').click();
  assert.equal(await p.locator('#battle-heading').textContent(),'Niveau 1-2','Niveau suivant accessible');
  await p.reload();
  await p.locator('#play').click();
  assert.deepEqual(await snapshot(),repeat,'Récompenses et progression conservées après rechargement');
  assert.deepEqual(errors,[],'Aucune exception pendant le parcours de découverte');
 }finally{await onboardingContext.close();}
 console.log('Première invocation, formation et collection OK');
 // Refonte : interface vivante et combat vivant, animations actives, dans un contexte jetable.
 const vivantContext=await browser.newContext({viewport:{width:390,height:844}});
 try{
  await vivantContext.addInitScript(()=>{if(!localStorage.getItem('dumpling-legends.profile.v1'))localStorage.setItem('dumpling-legends.profile.v1',JSON.stringify({name:'Test',coins:10000,gems:3000,owned:{bao:1,miso:1,nori:1,suki:1,yuzu:1},team:['bao','miso','nori','suki','yuzu']}));});
  const p=await vivantContext.newPage(),errors=[],failed=[],dialogs=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(baseURL))failed.push(r.url());});
  p.on('dialog',d=>{dialogs.push(d.message());d.dismiss();});
  await p.goto(classicURL);
  await p.locator('#title-screen [data-dialog="settings"]').click();await p.locator('#setting-fullscreen').uncheck();
  assert.equal(await p.locator('#setting-motion').isChecked(),false,'Animations actives pour ce parcours');
  assert.equal(await p.locator('#setting-sound').isChecked(),true,'Effets sonores proposés');
  await p.locator('#settings-close').click();
  await p.locator('#play').click();const village=p.locator('#village-screen');await village.waitFor({state:'visible'});
  assert.equal(await village.locator('.dl-lanternes .dl-lanterne').count(),7,'Lanternes du village');
  assert.equal(await village.locator('.dl-lanternes').evaluate(el=>getComputedStyle(el).pointerEvents),'none','Lanternes sans capter les clics');
  await assertVillageComposition(village,{width:390,height:844,motion:true});
  assert.equal(await p.locator('#global-nav [data-dialog="summon"] .dl-pastille').count(),1,'Pastille d’invocation avec 3 000 cristaux');
  assert.equal(await p.locator('#global-nav [data-dialog="summon"]').textContent(),'Invocation','Pastille sans texte ajouté');
  await p.locator('#global-nav [data-dialog="heroes"]').click();await p.locator('#open-team').click();
  const teamButtons=await p.locator('#team-view button:visible').allTextContents();
  assert.ok(!teamButtons.some(t=>['Campagne','Donjons','Raids'].includes(t.trim())),'Écran Équipe sans raccourcis en double : '+JSON.stringify(teamButtons));
  await p.locator('#team-campaign').click();await p.locator('#campaign-screen').waitFor({state:'visible'});
  assert.match(await p.locator('#campaign-stage-reward').textContent(),/212 pièces.*30 cristaux/,'Texte des gains conservé pour les lecteurs d’écran');
  assert.deepEqual(await p.locator('#campaign-stage-reward + .dl-gains .dl-gain').evaluateAll(n=>n.map(x=>x.dataset.gain)),['pieces','cristaux','objet'],'Gains en pictogrammes');
  await p.locator('#campaign-enter').click();await p.locator('#battle-mode').selectOption('auto');
  assert.equal(await p.evaluate(()=>profile.campaign.clears[1]||0),0);
  await p.locator('#battle-start').click();
  // Quitter pendant l'instant du K.-O. enregistre d'abord le résultat, sans demande de confirmation.
  await p.waitForFunction(()=>battle&&battle.status!=='running',null,{timeout:30000,polling:'raf'});
  assert.equal(await p.locator('#battle-result').isHidden(),true,'Dernier coup visible avant le résultat');
  await p.locator('#battle-back').click();
  await p.locator('#campaign-screen').waitFor({state:'visible'});
  assert.deepEqual(dialogs,[],'Aucune confirmation : résultat déjà enregistré');
  assert.equal(await p.evaluate(()=>profile.campaign.clears[1]),3,'Victoire enregistrée malgré la sortie immédiate');
  // Second combat : bandeau de compétence, particules, puis écran de résultat animé.
  await p.locator('#campaign-enter').click();await p.locator('#battle-mode').selectOption('auto');await p.locator('#battle-start').click();
  // Fixture visuelle : énergie pleine pour déclencher une compétence ; aucune règle ni sauvegarde modifiée.
  await p.evaluate(()=>battle.units.filter(u=>u.side==='ally').forEach(u=>{u.energy=100;}));
  await p.locator('#battle-live .dl-coupe').waitFor({state:'attached',timeout:10000});
  const canvas=await p.locator('#battle-live .dl-particules').evaluate(c=>({pointer:getComputedStyle(c).pointerEvents,width:c.getBoundingClientRect().width,arena:c.parentElement.clientWidth}));
  assert.equal(canvas.pointer,'none','Particules sans capter les clics');assert.ok(Math.abs(canvas.width-canvas.arena)<=1,'Particules à la largeur de l’arène');
  assert.ok(await p.locator('.battle-arena').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Arène animée sans débordement horizontal');
  await p.locator('#battle-live .dl-coupe').waitFor({state:'detached',timeout:10000});
  await p.locator('#battle-result').waitFor({state:'visible',timeout:30000});
  assert.equal(await p.locator('#battle-result-title').textContent(),'Victoire !');
  assert.equal(await p.locator('#battle-result .result-emblem').textContent(),'✦');
  assert.equal(await p.locator('#battle-result .dl-rayons').isVisible(),true,'Rayons de victoire');
  assert.equal(await p.locator('#battle-rating').textContent(),'★★★','Étoiles animées sans changer la note');
  assert.ok(await p.locator('#battle-result').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Résultat animé sans débordement horizontal');
  assert.deepEqual(errors,[],'Aucune exception avec les animations');assert.deepEqual(failed,[],'Ressources HTTP manquantes');
 }finally{await vivantContext.close();}
 console.log('Interface et combat vivants OK');
 const fallbackContext=await browser.newContext({viewport:{width:390,height:844}});
 const fallbackPage=await fallbackContext.newPage();
 const blocked=[];
 await fallbackPage.route(/\/assets\/(?:heroes\/bao|equipment\/bamboo-blade|raids\/oni|enemies\/bandit|enemies\/boss10)\.webp$/,route=>{blocked.push(route.request().url());return route.abort();});
 await fallbackPage.goto(classicURL);
 const fallbackResult=await fallbackPage.evaluate(async()=>{
  const bt=createBattleEngine(),cs=createCampaign(bt,createSummonEngine().normalize);
  const items=[
   [sprite(createSummonEngine().heroes.find(h=>h.id==='bao')),'data-hd-ready'],
   [createEquipmentIcon(equipmentCatalog().find(i=>i.id==='bamboo-blade')),'data-equipment-hd-ready'],
   [sprite(raidDefinitions()[0]),'data-raid-hd-ready'],
   [sprite(bt.enemies[0]),'data-enemy-hd-ready'],
   [sprite(cs.enemies(10)[0]),'data-enemy-hd-ready']
  ];
  const box=document.createElement('div');box.style.cssText='position:absolute;left:0;top:0;width:1px;height:1px;overflow:hidden';document.body.append(box);
  try{
   return await Promise.all(items.map(([svg,attr])=>new Promise((resolve,reject)=>{
    const image=svg.querySelector('image');
    if(!image){reject(Error('Image HD absente'));return;}
    const done=()=>resolve([svg.getAttribute(attr),svg.querySelector('[data-art-fallback]')?.getAttribute('visibility')!=='hidden',!svg.querySelector('image')]);
    image.addEventListener('error',done,{once:true});image.addEventListener('load',done,{once:true});box.append(svg);
    if(svg.hasAttribute(attr))done();
   })));
  }finally{box.remove();}
 });
 assert.deepEqual(fallbackResult,Array.from({length:5},()=>['false',true,true]),'Cinq familles de secours SVG réellement actives');
 assert.equal(new Set(blocked).size,5,'Cinq ressources HD volontairement indisponibles');
 await fallbackContext.close();
 console.log('Secours graphiques OK');
 // Nouveau jeu (index.html) : parcours d'un nouveau joueur jusqu'à la première victoire, sauvegarde partagée.
 const nouveau=await browser.newContext({viewport:{width:390,height:844}});
 try{
  const p=await nouveau.newPage(),errors=[],failed=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(baseURL))failed.push(r.url());});
  await p.goto(baseURL);
  await p.locator('#ecran-titre .appel').waitFor({state:'visible',timeout:30000});
  assert.equal(await p.locator('#rendu').count(),1,'Rendu PixiJS présent');
  await p.locator('#ecran-titre').click();
  await p.locator('#ecran-village .onglet.aventure').waitFor({state:'visible',timeout:20000});
  assert.equal(await p.locator('#ecran-village [data-enseigne]').count(),9,'Enseignes du village');
  // Coffre d'expédition : lancé à la première visite, la feuille s'ouvre et refuse un coffre vide.
  await p.locator('#ecran-village [data-action=coffre]').waitFor({state:'visible',timeout:10000});
  assert.ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('dumpling-legends.profile.v1')).idle?.since>0),'Coffre lancé dans la sauvegarde');
  await p.locator('#ecran-village [data-action=coffre]').click();
  await p.locator('.feuille-m.coffre .gains-coffre').waitFor({state:'visible',timeout:10000});
  assert.ok(await p.locator('.feuille-m.coffre .btn-or').isDisabled(),'Coffre vide : récupération impossible');
  await p.locator('.feuille-m .fermer').click();
  await p.locator('.feuille-fond').waitFor({state:'detached',timeout:5000});
  await p.locator('.onglet[data-onglet=invocation]').click();
  await p.locator('[data-tirage="10"]').waitFor({state:'visible',timeout:20000});
  await p.locator('[data-tirage="10"]').click();
  assert.equal(await p.evaluate(()=>{const v=JSON.parse(localStorage.getItem('dumpling-legends.profile.v1'));return Object.values(v.owned).reduce((a,b)=>a+b,0);}),10,'Dix héros enregistrés avant l’animation');
  await p.locator('.passer').click();
  await p.locator('text=Continuer').click({timeout:20000});
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('dumpling-legends.profile.v1')).team.length>0,null,{timeout:10000});
  await p.locator('#ecran-invocation .entete .btn-rond').click({timeout:20000});
  await p.locator('#ecran-village .onglet.aventure').waitFor({state:'visible',timeout:20000});
  await p.locator('#ecran-village .onglet.aventure').click();
  await p.locator('#ecran-modes .mode[data-mode=campagne]').click({timeout:20000});
  await p.locator('#ecran-campagne [data-action=combattre]').click({timeout:20000});
  await p.locator('#ecran-combat .portrait').first().waitFor({state:'visible',timeout:20000});
  assert.ok(await p.evaluate(()=>['sol','fond','torii'].every(n=>PIXI.Assets.cache.has('assets/arenes/lanternes/'+n+'.webp'))),'Arène peinte chargée pour le chapitre 1');
  await p.locator('[data-vitesse]').click();await p.locator('[data-vitesse]').click();
  await p.locator('#ecran-combat .resultat').waitFor({state:'visible',timeout:90000});
  const profil=await p.evaluate(()=>JSON.parse(localStorage.getItem('dumpling-legends.profile.v1')));
  assert.ok(profil.campaign.clears[1]>=1,'Première victoire enregistrée');
  assert.ok(await p.evaluate(()=>{try{createSummonEngine().normalize(JSON.parse(localStorage.getItem('dumpling-legends.profile.v1')));return true;}catch{return false;}}),'Sauvegarde lisible par les moteurs');
  // Écrans de la base du jeu : héros et équipement, sac et forge, missions, donjons, raids, réglages.
  const visible=sel=>p.locator(sel+':visible').first();
  await visible('#ecran-combat .resultat [data-action]').waitFor({timeout:20000});
  await visible('#ecran-combat .resultat .btn-laque').click();
  await visible('#ecran-campagne .etape').waitFor({timeout:20000});
  await p.evaluate(()=>{});
  await visible('#ecran-campagne .entete .btn-rond').click();
  await visible('#ecran-modes .mode[data-mode=donjons]').click({timeout:20000});
  await visible('#ecran-donjons .lieu[data-lieu=forge]').click({timeout:20000});
  await visible('#ecran-donjons [data-action=combattre]').waitFor({timeout:10000});
  assert.equal(await p.locator('#ecran-donjons .niveaux button').count(),5,'Cinq difficultés de donjon');
  await visible('#ecran-donjons > .btn-rond').click();
  await visible('#ecran-modes .mode[data-mode=raids]').click({timeout:20000});
  await visible('#ecran-raids .lieu[data-lieu=turtle]').click({timeout:20000});
  assert.match(await p.locator('#ecran-raids .mecanique').textContent(),/Carapace ancestrale/,'Mécanique du raid annoncée');
  await visible('#ecran-raids > .btn-rond').click();
  await visible('.onglet[data-onglet=sac]').click({timeout:20000});
  await visible('#ecran-sac .carte-o[data-objet=bamboo-blade]').click({timeout:20000});
  await visible('[data-action=forger]').click({timeout:10000});
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('dumpling-legends.profile.v1')).forgeLevels['bamboo-blade']===1,null,{timeout:10000});
  await visible('.feuille-m .fermer').click();
  await visible('.onglet[data-onglet=missions]').click({timeout:20000});
  await visible('#ecran-missions .mission').waitFor({timeout:20000});
  assert.ok(await p.locator('#ecran-missions .mission').count()>=5,'Missions affichées');
  await visible('.onglet[data-onglet=heros]').click({timeout:20000});
  const premier=await p.evaluate(()=>JSON.parse(localStorage.getItem('dumpling-legends.profile.v1')).team[0]);
  await visible('#ecran-heros .carte-h[data-heros="'+premier+'"]').click({timeout:20000});
  await p.locator('#ecran-heros .fiche .onglets button').nth(1).click({timeout:10000});
  await p.locator('#ecran-heros .slot-eq .carte-o').first().click();
  const equiper=p.locator('.feuille-m .btn-or:visible').first();
  if(await equiper.count()){await equiper.click();await p.waitForFunction(id=>Object.keys(JSON.parse(localStorage.getItem('dumpling-legends.profile.v1')).equipped[id]||{}).length>0,premier,{timeout:10000});}
  assert.ok(await p.evaluate(()=>{try{const v=createSummonEngine().normalize(JSON.parse(localStorage.getItem('dumpling-legends.profile.v1')));return v.inventory&&v.missions&&v.campaign;}catch{return false;}}),'Sauvegarde toujours valide après forge et équipement');
  assert.deepEqual(errors,[],'Aucune exception dans le nouveau jeu');assert.deepEqual(failed,[],'Ressources manquantes dans le nouveau jeu');
 }finally{await nouveau.close();}
 console.log('Nouveau jeu : invocation, équipe, victoire, donjons, raids, forge, missions et équipement OK');
 // Profil Noctiloom : pseudo et photo (ou initiale) viennent du module commun et suivent ses changements.
 const compte=await browser.newContext({viewport:{width:390,height:844}});
 try{
  const p=await compte.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{if(!sessionStorage.getItem('graine')){sessionStorage.setItem('graine','1');localStorage.setItem('noctiloom:profil',JSON.stringify({v:1,pseudo:'Lumi',couleur:'#ff7aa8',cree:1,maj:1,photo:''}));localStorage.setItem('dumpling-legends.profile.v1',JSON.stringify({name:'Local',coins:500,gems:300,owned:{bao:1},team:['bao']}));}});
  await p.goto(baseURL);
  await p.locator('#ecran-titre .appel').waitFor({state:'visible',timeout:30000});
  await p.locator('#ecran-titre').click();
  const joueur=p.locator('#ecran-village .joueur');
  await joueur.waitFor({state:'visible',timeout:20000});
  assert.equal((await joueur.locator('[data-nom]').textContent()).trim(),'Lumi','Pseudo Noctiloom affiché');
  assert.equal(await joueur.locator('.avatar').getAttribute('data-source'),'initiale','Initiale sur la couleur du profil sans photo');
  await p.evaluate(()=>NoctiloomProfil.enregistrer({pseudo:'Lumière',couleur:'#b78cff',photo:'data:image/jpeg;base64,'+btoa('photo')}));
  await p.waitForFunction(()=>document.querySelector('#ecran-village .joueur [data-nom]')?.textContent==='Lumière',null,{timeout:5000});
  assert.equal(await joueur.locator('.avatar').getAttribute('data-source'),'photo','Photo du compte affichée');
  await joueur.click();
  await p.locator('.carte-profil a[href="../#/profil"]').waitFor({state:'visible',timeout:5000});
  assert.ok(await p.locator('#reglage-nom').isHidden(),'Nom local masqué quand le profil Noctiloom existe');
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('dumpling-legends.profile.v1')).name),'Local','Sauvegarde du jeu inchangée');
  assert.deepEqual(errors,[],'Aucune exception avec un profil Noctiloom');
 }finally{await compte.close();}
 console.log('Profil Noctiloom : pseudo, initiale, photo et suivi des changements OK');
} finally {await browser.close();}
