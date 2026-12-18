import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
// Interface classique (forge, inventaire, donjons, raids, missions) : classique.html.
const html=fs.readFileSync('classique.html','utf8');
// Nouveau jeu (index.html) : mêmes moteurs de règles, rendu PixiJS dans jeu/.
{
 const page=fs.readFileSync('index.html','utf8');
 for(const match of page.matchAll(/(?:src|href)="([^"]+)"/g)){const path=match[1];if(!/^(https?:|#|data:)/.test(path))assert.ok(fs.existsSync(path),'Fichier absent (nouveau jeu) : '+path);}
 for(const moteur of ['summon-engine.js','hero-engine.js','battle-engine.js','campaign-engine.js','equipment-engine.js','progression-engine.js'])assert.ok(page.includes('src="'+moteur+'"'),'Moteur non chargé par le nouveau jeu : '+moteur);
 const modules=fs.readdirSync('jeu').filter(f=>f.endsWith('.js'));
 for(const f of modules){const code=fs.readFileSync('jeu/'+f,'utf8');for(const [,dep] of code.matchAll(/from '\.\/([^']+)'/g))assert.ok(fs.existsSync('jeu/'+dep),'Module absent : '+dep+' (importé par '+f+')');for(const [,img] of code.matchAll(/'(assets\/[^'$`]+\.(?:webp|png|svg))'/g))assert.ok(fs.existsSync(img),'Image absente : '+img+' dans '+f);}
 const css=fs.readFileSync('jeu/style.css','utf8');
 for(const match of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)){const path=match[1].trim();if(!/^(https?:|data:|#)/.test(path))assert.ok(fs.existsSync('jeu/'+path),'Ressource CSS absente : '+path);}
 assert.ok(page.includes('vendor/pixi.min.js')&&fs.existsSync('vendor/LICENSE-pixi.txt'),'PixiJS et sa licence');
}
const scripts=[...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(x=>x[1]);
for(const script of scripts)new vm.Script(fs.readFileSync(script,'utf8'),{filename:script});
for(const match of html.matchAll(/(?:src|href)="([^"]+)"/g)){const path=match[1];if(!/^(https?:|#|data:)/.test(path))assert.ok(fs.existsSync(path),'Fichier absent : '+path);}
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);assert.equal(new Set(ids).size,ids.length,'Identifiants dupliqués');
const context=vm.createContext({console});for(const script of scripts.filter(s=>!s.startsWith('app-')&&!s.startsWith('adventure-ui-')))vm.runInContext(fs.readFileSync(script,'utf8'),context,{filename:script});
assert.equal(vm.runInContext('Object.keys(DUMPLING_ART).sort().join(",")===createSummonEngine().heroes.map(h=>h.id).sort().join(",")',context),true,'Portraits pour tous les héros');
assert.equal(vm.runInContext('new Set(Object.values(DUMPLING_ART).map(h=>h.shape)).size',context),12,'Silhouettes distinctes');
assert.equal(vm.runInContext('Object.keys(DUMPLING_HD).length',context),12,'Douze sprites HD');
assert.equal(vm.runInContext('Object.keys(DUMPLING_HD).sort().join(",")===Object.keys(DUMPLING_ART).sort().join(",")',context),true,'Illustrations HD pour tous les héros');
for(const [id,path] of Object.entries(vm.runInContext('DUMPLING_HD',context))){
 assert.ok(vm.runInContext('Object.keys(DUMPLING_ART)',context).includes(id),'Identifiant HD connu');
 assert.ok(fs.existsSync(path),'Sprite HD absent : '+path);
}
assert.equal(vm.runInContext('Object.keys(EQUIPMENT_ART).sort().join(",")===equipmentCatalog().map(i=>i.id).sort().join(",")',context),true,'Illustrations pour tous les équipements');
assert.equal(vm.runInContext('new Set(Object.values(EQUIPMENT_ART).map(i=>i[3])).size',context),12,'Douze silhouettes d’équipement');
assert.equal(vm.runInContext('Object.keys(EQUIPMENT_HD).sort().join(",")===Object.keys(EQUIPMENT_ART).sort().join(",")',context),true,'Douze équipements HD correspondant au catalogue');
for(const [id,path] of Object.entries(vm.runInContext('EQUIPMENT_HD',context))){
 assert.ok(fs.existsSync(path),'Équipement HD absent : '+id);
}
assert.equal(vm.runInContext('Object.keys(RAID_ART).sort().join(",")===raidDefinitions().map(d=>d.id).sort().join(",")',context),true,'Portraits de tous les boss de raid');
assert.equal(vm.runInContext('Object.keys(RAID_HD).sort().join(",")===Object.keys(RAID_ART).sort().join(",")',context),true,'Trois colosses HD correspondant au moteur');
for(const [id,path] of Object.entries(vm.runInContext('RAID_HD',context)))assert.ok(fs.existsSync(path),'Sprite HD de raid absent : '+id);
assert.equal(vm.runInContext('Object.keys(ENEMY_HD).sort().join(",")===createBattleEngine().enemies.map(h=>h.id).sort().join(",")',context),true,'Cinq familles HD correspondant au moteur');
for(const [id,path] of Object.entries(vm.runInContext('ENEMY_HD',context)))assert.ok(fs.existsSync(path),'Sprite HD ennemi absent : '+id);
assert.equal(vm.runInContext(`(()=>{
 const bt=createBattleEngine(),cs=createCampaign(bt,createSummonEngine().normalize);
 const bosses=cs.stages.filter(s=>s.boss).map(s=>cs.enemies(s.id)[0]);
 return Object.keys(CAMPAIGN_BOSS_HD).sort().join(",")===bosses.map(h=>h.id).sort().join(",")&&bosses.every(h=>campaignBossArtId(h)===h.id)&&cs.stages.every(s=>cs.enemies(s.id).every(h=>campaignBossArtId(h)===(h.id.startsWith('boss')?h.id:null)))&&bt.enemies.every(h=>campaignBossArtId(h)===null)&&raidDefinitions().every(d=>campaignBossArtId({id:'raid-'+d.id})===null);
})()`,context),true,'Correspondance exclusive des trois boss de campagne');
for(const [id,path] of Object.entries(vm.runInContext('CAMPAIGN_BOSS_HD',context)))assert.ok(fs.existsSync(path),'Sprite HD boss de campagne absent : '+id);
assert.equal(vm.runInContext(`(()=>{
 const bt=createBattleEngine(),normalize=createSummonEngine().normalize,cs=createCampaign(bt,normalize),du=createDungeons(bt,normalize);
 const matches=h=>enemyArtId(h)===bt.enemies.find(e=>e.gear===h.gear)?.id;
 return bt.enemies.every(matches)&&cs.stages.every(s=>cs.enemies(s.id).every(h=>h.id.startsWith('boss')?enemyArtId(h)===null:matches(h)))&&du.definitions.every(d=>[1,2,3,4,5].every(l=>du.enemies(d.id,l).every(matches)))&&enemyArtId({id:'bao',gear:'shield'})===null;
})()`,context),true,'Correspondances graphiques des ennemis de campagne et donjon sans modifier le moteur');
for(const area of ['lanterns','mist','celestial','forge','jade','moon','treasure']){
 assert.ok(fs.existsSync('assets/ui/adventure-'+area+'.svg'),'Décor absent : '+area);
 assert.ok(fs.existsSync('assets/ui/adventure-'+area+'-illustration.webp'),'Illustration absente : '+area);
}
// Les ressources CSS locales doivent aussi exister, même si elles ne sont pas dans le HTML.
for(const [,file] of html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)){
 const css=fs.readFileSync(file,'utf8');
 for(const match of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)){
  const path=match[1].trim();if(!/^(https?:|data:|#)/.test(path))assert.ok(fs.existsSync(path),'Ressource CSS absente : '+path+' dans '+file);
 }
}
assert.equal(vm.runInContext(`(()=>{
 const en=createSummonEngine(),bt=createBattleEngine(),all=[...en.heroes,...bt.enemies,...raidDefinitions()];
 return all.every(h=>battleFxFor({kind:'hit'},h)?.element!=='neutral')&&new Set(Object.values(BATTLE_FX_ELEMENTS)).size===9&&Object.keys(BATTLE_FX_ELEMENTS).every(element=>battleFxFor({kind:'skill'},{element}).element===BATTLE_FX_ELEMENTS[element])&&
 raidDefinitions().every(h=>battleFxFor({kind:BATTLE_FX_MECHANICS[h.mechanic]},h).mechanic===h.mechanic&&battleFxFor({kind:'hit'},h).mechanic===null)&&
 battleFxFor({kind:'heal'},{element:'Nature'}).kind==='heal'&&battleFxFor({kind:'shield'},{element:'Terre'}).kind==='shield'&&battleFxFor(null,{})===null&&battleFxFor({kind:'unknown'},{})===null&&battleFxFor({kind:'hit'},{element:'inconnu'}).element==='neutral'&&[1,2,4].every(speed=>battleFxDuration(speed)===360/speed);
})()`,context),true,'Neuf signatures élémentaires, soins, boucliers, trois techniques de raid et cadence visuelle');
const result=vm.runInContext("function regression(){\n const en=createSummonEngine(),hs=createHeroSystem(en.heroes,en.normalize),eq=createEquipmentSystem(en.normalize),ms=createMissions(en.normalize),fg=createForge(en.normalize,eq),bt=createBattleEngine(),cs=createCampaign(bt,en.normalize),du=createDungeons(bt,en.normalize),ra=createRaids(en.normalize);\n let tests=0,simulations=0;const ck=(c,m)=>{if(!c)throw Error(m);tests++;};\n const ids=['bao','miso','nori','suki','yuzu'];\n let p=en.normalize({name:'Test',coins:100000,gems:300,owned:Object.fromEntries(ids.map(id=>[id,1])),team:ids,inventory:{'bamboo-blade':5,'linen-robe':2},equipped:{bao:{weapon:'bamboo-blade'}},progress:Object.fromEntries(ids.map(id=>[id,{level:20,rank:1}]))});\n ck(p.team.length===5&&p.inventory['bamboo-blade']===5,'migration');ck(JSON.stringify(en.normalize(JSON.parse(JSON.stringify(p))))===JSON.stringify(p),'aller-retour sauvegarde');\n ck(!cs.unlocked(p,2)&&!du.unlocked(p,'forge',2)&&!ra.unlocked(p,'oni',2),'verrouillage initial');\n function run(p,foes,auto){const b=bt.start(p.team.map(id=>({hero:en.heroes.find(h=>h.id===id),stats:hs.stats(id,p)})),foes);b.auto=auto;while(b.status==='running'){const actor=bt.awaiting(b);if(actor){const action=actor.energy>=100?'skill':'attack',targets=bt.targets(b,actor,action);if(!bt.act(b,actor.key,action,targets[0].key))throw Error('Action manuelle invalide');}else bt.step(b);}ck(b.turn<=240&&b.units.every(u=>u.hp>=0&&u.hp<=u.maxHp&&u.energy>=0&&u.energy<=100),'bornes du combat');simulations++;return b;}\n function verifyBoth(foes,label){const b=run(p,foes,true),m=run(p,foes,false);ck(b.status==='victory'&&m.status==='victory','Accessible aux R niveau 20 : '+label);return b;}\n for(let n=1;n<=30;n++){const b=verifyBoth(cs.enemies(n),'campagne '+n);const r=cs.settle(p,n,b);ck(r.ok&&r.first&&r.itemId&&r.next.campaign.clears[n]>=1,'récompense campagne '+n);p=r.next;}\n for(const d of du.definitions)for(let l=1;l<=5;l++){const b=verifyBoth(du.enemies(d.id,l),d.id+' '+l);const r=du.settle(p,d.id,l,b);ck(r.ok&&r.first&&(!d.slot||eq.get(r.itemId).slot===d.slot),'récompense donjon');p=r.next;}\n for(const d of ra.definitions)for(let l=1;l<=3;l++){const b=verifyBoth(ra.enemies(d.id,l),d.id+' '+l);const r=ra.settle(p,d.id,l,b);ck(r.ok&&r.first&&(!r.itemId||l===3),'récompense raid');p=r.next;}\n const repeat=cs.settle(p,1,{status:'victory',units:[{side:'ally',hp:1}]});ck(repeat.ok&&!repeat.first&&repeat.gems===0,'pas de double récompense initiale');\n let s=en.summon(p,10,()=>0);ck(s.ok&&s.next.pulls===10&&s.next.missions.counts.pulls===10,'invocation');let m=ms.claim(s.next,'daily-summon');ck(m.ok&&!ms.claim(m.next,'daily-summon').ok,'mission une seule fois');\n const cost=fg.quote(p,'bamboo-blade');let f=fg.upgrade(p,'bamboo-blade');ck(f.ok&&f.next.coins===p.coins-cost.coins&&hs.stats('bao',f.next).atk>hs.stats('bao',p).atk,'forge');ck(!eq.equip(en.normalize({owned:{bao:1,miso:1},inventory:{'bamboo-blade':1},equipped:{bao:{weapon:'bamboo-blade'}}}),'miso','bamboo-blade').ok,'pas de double équipement');\n ck(Object.keys(f.next.campaign.clears).length===30&&Object.values(f.next.dungeons.clears).every(x=>Object.keys(x).length===5)&&Object.values(f.next.raids.clears).every(x=>Object.keys(x).length===3),'préservation de la progression');\n const b=bt.start(p.team.map(id=>({hero:en.heroes.find(h=>h.id===id),stats:hs.stats(id,p)})),cs.enemies(1));b.auto=false;const actor=bt.awaiting(b);ck(actor&&bt.step(b)==='waiting'&&b.turn===0,'attente manuelle');ck(!bt.act(b,actor.key,'attack','ally0')&&b.turn===0,'cible interdite');ck(bt.act(b,actor.key,'attack','enemy0')&&b.turn===1,'action manuelle');return {tests,simulations};\n}\nregression();",context);console.log(result);

console.log('Tests de sauvegarde :',vm.runInContext("function saveRegression(){\n const en=createSummonEngine(),sv=createSaveTools(en.normalize);let tests=0;const ck=(c,m)=>{if(!c)throw Error(m);tests++;};\n const p=en.normalize({name:'Test',level:2,coins:1234,gems:321,owned:{bao:1},team:['bao'],progress:{bao:{level:4,rank:2}},inventory:{'bamboo-blade':2},equipped:{bao:{weapon:'bamboo-blade'}},forgeLevels:{'bamboo-blade':3},campaign:{clears:{1:3}},dungeons:{clears:{forge:{1:2}}},raids:{clears:{oni:{1:3}}},preferences:{mode:'manual',speed:4,motion:true,fullscreen:false}});\n const text=sv.encode(p);const r=sv.decode(text);ck(r.ok&&JSON.stringify(r.next)===JSON.stringify(p),'export/import complet');\n ck(sv.decode(JSON.stringify({name:'Ancien',level:1,coins:1000,gems:300})).ok,'ancienne sauvegarde');\n for(const bad of ['{','[]','{}',JSON.stringify({name:'Test',level:1,coins:-1,gems:300}),JSON.stringify({...p,owned:{inconnu:1}}),JSON.stringify({...p,equipped:{bao:{weapon:'jade-charm'}}}),JSON.stringify({...p,preferences:{speed:99}}),JSON.stringify({...JSON.parse(text),version:999}),JSON.stringify({...JSON.parse(text),profile:{name:'Test',level:1,coins:1000,gems:300}}),' '.repeat(sv.maxLength+1)])ck(!sv.decode(bad).ok,'fichier invalide rejeté');\n const m=new Map(),storage={setItem(k,v){m.set(k,v);},getItem(k){return m.get(k);}};const key='profile',backup='backup';m.set(key,JSON.stringify(p));const next=en.normalize({...p,name:'Nouveau',coins:500});const ok=sv.replace(storage,key,backup,p,next);ck(ok.ok&&JSON.parse(m.get(key)).name==='Nouveau','import appliqué');ck(sv.decode(m.get(backup)).next.name==='Test','secours préservé');\n const restored=sv.replace(storage,key,backup,ok.next,sv.decode(m.get(backup)).next);ck(restored.ok&&restored.next.name==='Test'&&sv.decode(m.get(backup)).next.name==='Nouveau','restauration et secours inversé');\n for(const fail of [key,backup]){const before=m.get(key);const badStorage={setItem(k,v){if(k===fail)throw Error('quota');m.set(k,v);}};ck(!sv.replace(badStorage,key,backup,p,next).ok&&m.get(key)===before,'écriture échouée sans écrasement');}\n const summoned=en.summon(p,1,()=>0);ck(summoned.ok&&summoned.next.preferences.mode==='manual'&&summoned.next.preferences.speed===4,'préférences préservées');return tests;\n}\nsaveRegression();",context));
console.log('Tests du coffre d’expédition :',vm.runInContext("function idleRegression(){\n const en=createSummonEngine(),id=createIdle(en.normalize),sv=createSaveTools(en.normalize);let tests=0;const ck=(c,m)=>{if(!c)throw Error(m);tests++;};const h=3600000,t0=1700000000000;\n let p=en.normalize({name:'Test',coins:0,gems:0});ck(!Object.hasOwn(p,'idle'),'pas de champ avant lancement');\n ck(sv.decode(sv.encode(p)).ok,'ancienne sauvegarde compatible');\n let r=id.collect(p,t0);ck(!r.ok&&r.next.idle.since===t0,'premier passage : le coffre démarre sans rien donner');p=r.next;\n ck(!id.collect(p,t0+30000).ok,'coffre vide refusé');\n r=id.collect(p,t0+2*h);ck(r.ok&&r.coins===120&&r.gems===2&&r.next.idle.since===t0+2*h&&r.next.coins===120,'deux heures de butin');p=r.next;\n r=id.collect(p,t0+2*h+40*h);ck(r.ok&&r.hours===12&&r.coins===720,'plafond de douze heures');p=r.next;\n const recule=id.collect(p,t0);ck(!recule.ok&&recule.next.idle.since===t0&&recule.next.coins===p.coins,'horloge reculée sans gain');\n const c={...p,campaign:{clears:Object.fromEntries(Array.from({length:30},(_,i)=>[i+1,3]))}};ck(id.rate(en.normalize(c)).coins>id.rate(p).coins,'la campagne accélère le coffre');\n const d=sv.decode(sv.encode(p));ck(d.ok&&d.next.idle.since===p.idle.since,'export et import du coffre');\n ck(!sv.decode(JSON.stringify({format:'dumpling-legends-save',version:1,profile:{...p,idle:{since:-5}}})).ok,'coffre invalide rejeté');\n ck(JSON.stringify(en.normalize(JSON.parse(JSON.stringify(p))))===JSON.stringify(p),'aller-retour');return tests;\n}\nidleRegression();",context));

// Audit final des illustrations : dimensions et canal alpha lus dans les en-têtes WebP.
const webpAssets=fs.readdirSync('assets',{recursive:true}).map(p=>'assets/'+p.replaceAll('\\','/')).filter(p=>p.endsWith('.webp'));
function webpInfo(path){
 const b=fs.readFileSync(path);assert.equal(b.toString('ascii',0,4),'RIFF',path);assert.equal(b.toString('ascii',8,12),'WEBP',path);
 let width,height,alpha=false;
 for(let p=12;p+8<=b.length;){
  const tag=b.toString('ascii',p,p+4),n=b.readUInt32LE(p+4),q=p+8;
  assert.ok(q+n<=b.length,'Bloc WebP tronqué : '+path);
  if(tag==='VP8X'&&n>=10){width=1+b.readUIntLE(q+4,3);height=1+b.readUIntLE(q+7,3);alpha=!!(b[q]&16);}
  else if(tag==='VP8L'&&n>=5){const bits=b.readUInt32LE(q+1);width??=(bits&0x3fff)+1;height??=((bits>>>14)&0x3fff)+1;alpha||=!!(bits&0x10000000);}
  else if(tag==='VP8 '&&n>=10){width??=b.readUInt16LE(q+6)&0x3fff;height??=b.readUInt16LE(q+8)&0x3fff;}
  else if(tag==='ALPH')alpha=true;
  p=q+n+(n%2);
 }
 assert.ok(width>0&&height>0,'Dimensions WebP invalides : '+path);return {width,height,alpha,bytes:b.length};
}
// Les arènes de combat (assets/arenes) ne sont chargées qu'à l'entrée d'un combat, une à la fois : budget à part.
const activeWebp=webpAssets.filter(p=>p!=='assets/title-full.webp'&&!p.startsWith('assets/arenes/'));
let totalArtBytes=0,sprites=0;
for(const path of activeWebp){
 const info=webpInfo(path);totalArtBytes+=info.bytes;
 if(/^assets\/(heroes|equipment|enemies|raids)\//.test(path)){
  const side=path.startsWith('assets/equipment/')?256:512;
  assert.deepEqual([info.width,info.height],[side,side],'Dimensions du sprite : '+path);
  assert.ok(info.alpha,'Transparence du sprite : '+path);sprites++;
 }
}
assert.ok(sprites>=35,'Catalogue graphique complet');
assert.ok(activeWebp.length>=50,'Décors et sprites présents');
assert.ok(totalArtBytes<=7*1024*1024,'Budget des illustrations actives : 7 Mio');
// Arènes peintes (outils/arenes) : chaque calque déclaré existe, une arène pèse au plus 512 Kio, l'ensemble 3 Mio.
{
 const donnees=fs.readFileSync('jeu/arenes-donnees.js','utf8').replace(/^\/\/.*\n/,'').replace(/^export default /,'').replace(/;\s*$/,'');
 const arenes=JSON.parse(donnees);let total=0,nb=0;
 for(const [id,a] of Object.entries(arenes)){
  if(id==='cadre')continue;nb++;let poids=0;
  assert.ok(a.calques.some(k=>k.nom==='sol')&&a.calques.some(k=>k.nom==='fond'),'Arène sans sol ni fond : '+id);
  for(const k of a.calques){assert.ok(fs.existsSync(k.src),'Calque d’arène absent : '+k.src);const info=webpInfo(k.src);assert.deepEqual([info.width,info.height],[k.l,k.h],'Dimensions du calque : '+k.src);poids+=info.bytes;}
  assert.ok(poids<=512*1024,'Arène trop lourde : '+id);total+=poids;
 }
 assert.ok(nb>=7&&total<=3*1024*1024,'Sept arènes, 3 Mio au plus');
 const orphelins=webpAssets.filter(p=>p.startsWith('assets/arenes/')&&!Object.values(arenes).some(a=>a.calques?.some(k=>k.src===p)));
 assert.deepEqual(orphelins,[],'Calques d’arène inutilisés');
}
// Icônes en pixel art HD : chaque nom de jeu/icones.js a son PNG transparent de 256 × 256 (grille de 64 agrandie ×4).
{
 const noms=JSON.parse(/NOMS=(\[[^\]]*\])/.exec(fs.readFileSync('jeu/icones.js','utf8'))[1]);
 for(const n of noms){const f='assets/ui/icones/'+n+'.png';assert.ok(fs.existsSync(f),'Icône absente : '+f);const b=fs.readFileSync(f);
  assert.ok(b.readUInt32BE(0)===0x89504e47&&b.readUInt32BE(16)===256&&b.readUInt32BE(20)===256&&b[25]===6,'Icône PNG RGBA 256 × 256 attendue : '+f);}
 assert.deepEqual(fs.readdirSync('assets/ui/icones').filter(f=>!noms.includes(f.replace(/\.png$/,''))),[],'Icônes inutilisées');
}
console.log('Audit WebP :',activeWebp.length,'images,',sprites,'sprites transparents,',totalArtBytes,'octets');
