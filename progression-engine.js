'use strict';
function missionDefinitions(){return [
 {id:'daily-battle',daily:true,name:'En route !',description:'Remporter 3 combats aujourd’hui.',metric:'wins',target:3,coins:300,gems:30},
 {id:'daily-summon',daily:true,name:'Nouvelles recrues',description:'Invoquer 3 héros aujourd’hui.',metric:'pulls',target:3,coins:150,gems:30},
 {id:'daily-dungeon',daily:true,name:'Explorateur',description:'Remporter 2 combats en donjon aujourd’hui.',metric:'dungeon',target:2,coins:400,gems:20},
 {id:'daily-raid',daily:true,name:'Chasseur de colosses',description:'Remporter 1 raid aujourd’hui.',metric:'raid',target:1,coins:400,gems:30},
 {id:'daily-forge',daily:true,name:'Apprenti forgeron',description:'Améliorer 1 équipement aujourd’hui.',metric:'forge',target:1,coins:200,gems:20},
 {id:'collection-5',name:'Première troupe',description:'Posséder 5 héros différents.',metric:'heroes',target:5,coins:500,gems:90},
 {id:'campaign-10',name:'Protecteur des lanternes',description:'Terminer 10 niveaux de campagne.',metric:'campaign',target:10,coins:1000,gems:120},
 {id:'campaign-30',name:'Légende du royaume',description:'Terminer les 30 niveaux de campagne.',metric:'campaign',target:30,coins:2500,gems:300},
 {id:'dungeon-20',name:'Maître des profondeurs',description:'Terminer les 20 difficultés de donjon.',metric:'dungeonClears',target:20,coins:2000,gems:150},
 {id:'raid-9',name:'Vainqueur des colosses',description:'Terminer les 9 difficultés de raid.',metric:'raidClears',target:9,coins:2500,gems:200},
 {id:'forge-5',name:'Artisan accompli',description:'Atteindre +5 sur un type d’équipement.',metric:'forgeMax',target:5,coins:1000,gems:90},
 {id:'wins-50',name:'Vétéran',description:'Remporter 50 combats.',metric:'battleWins',target:50,coins:1500,gems:150}
 ];}
function localMissionDay(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function normalizeMissions(p){
 const m=p.missions||{},defs=missionDefinitions(),day=typeof m.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(m.day)?m.day:'';
 const counts={},dailyClaimed={},claimed={};
 for(const k of ['wins','pulls','dungeon','raid','forge'])counts[k]=Number.isSafeInteger(m.counts?.[k])&&m.counts[k]>=0?m.counts[k]:0;
 for(const d of defs){if(d.daily&&m.dailyClaimed?.[d.id]===true)dailyClaimed[d.id]=true;if(!d.daily&&m.claimed?.[d.id]===true)claimed[d.id]=true;}
 return {missions:{day,counts,dailyClaimed,claimed}};
}
function missionRoll(p,day){if(day>p.missions.day){p.missions.day=day;p.missions.counts={wins:0,pulls:0,dungeon:0,raid:0,forge:0};p.missions.dailyClaimed={};}return p.missions.day===day;}
function missionRecord(p,key,amount=1,day=localMissionDay()){if(!missionRoll(p,day)||!Object.hasOwn(p.missions.counts,key)||!Number.isSafeInteger(amount)||amount<1)return;p.missions.counts[key]+=amount;}
function createMissions(normalize){
 const definitions=missionDefinitions();
 function progress(p,d,day=localMissionDay()){if(d.daily)return p.missions.day===day?p.missions.counts[d.metric]:0;const metrics={heroes:Object.keys(p.owned).length,campaign:Object.keys(p.campaign.clears).length,dungeonClears:Object.values(p.dungeons.clears).reduce((s,x)=>s+Object.keys(x).length,0),raidClears:Object.values(p.raids.clears).reduce((s,x)=>s+Object.keys(x).length,0),forgeMax:Math.max(0,...Object.values(p.forgeLevels)),battleWins:p.battleWins};return metrics[d.metric]||0;}
 function claimed(p,d,day=localMissionDay()){return d.daily?p.missions.day===day&&!!p.missions.dailyClaimed[d.id]:!!p.missions.claimed[d.id];}
 function claim(p,id,day=localMissionDay()){const next=normalize(p),d=definitions.find(x=>x.id===id);if(!d)return {ok:false,error:'Mission inconnue.'};if(d.daily&&!missionRoll(next,day))return {ok:false,error:'Date antérieure à la dernière session.'};if(claimed(next,d,day)||progress(next,d,day)<d.target)return {ok:false,error:'Mission non terminée ou déjà récupérée.'};(d.daily?next.missions.dailyClaimed:next.missions.claimed)[id]=true;next.coins+=d.coins;next.gems+=d.gems;return {ok:true,next};}
 return {definitions,progress,claimed,claim};
}
function normalizeForge(p,inventory){const forgeLevels={};for(const item of equipmentCatalog()){const v=p.forgeLevels?.[item.id];if(inventory[item.id]&&Number.isInteger(v)&&v>0)forgeLevels[item.id]=Math.min(5,v);}return {forgeLevels};}
function forgedBonus(item,p,level){const n=level??p.forgeLevels?.[item.id]??0;return Object.fromEntries(Object.entries(item.bonus).map(([k,v])=>[k,Math.round(v*(1+n*.12))]));}
function createForge(normalize,gear){
 function quote(p,id){const item=gear.get(id);if(!item||!p.inventory[id])return null;const level=p.forgeLevels[id]||0,coins=({R:150,SR:300,SSR:600}[item.rarity])*(level+1),copies=level>=2?1:0;const free=gear.available(p,id),spare=Math.min(free,Math.max(0,p.inventory[id]-1));return {item,level,coins,copies,spare,can:level<5&&p.coins>=coins&&spare>=copies,current:forgedBonus(item,p),next:forgedBonus(item,p,Math.min(5,level+1))};}
 function upgrade(p,id,day=localMissionDay()){const next=normalize(p),q=quote(next,id);if(!q||!q.can)return {ok:false,error:'Niveau maximum ou ressources insuffisantes.'};next.coins-=q.coins;if(q.copies)next.inventory[id]-=q.copies;next.forgeLevels[id]=q.level+1;missionRecord(next,'forge',1,day);return {ok:true,next};}
 return {quote,upgrade};
}
// Coffre d'expédition : pendant l'absence du joueur, l'équipe ramène des pièces et quelques cristaux.
// Le champ « idle » n'existe qu'une fois le coffre lancé : les sauvegardes et exports plus anciens restent valides.
function normalizeIdle(p){const s=p.idle?.since;return Number.isSafeInteger(s)&&s>0?{idle:{since:s}}:{};}
function createIdle(normalize){
 const capHours=12,hour=3600000;
 function rate(p){const n=Object.keys(p.campaign.clears).length;return {coins:60+n*20,gems:1+Math.floor(n/5)};}
 function pending(p,now=Date.now()){
  const r=rate(p),since=p.idle?.since;
  if(!since)return {started:false,hours:0,coins:0,gems:0,full:false,rate:r,capHours};
  const hours=Math.max(0,Math.min(capHours,(now-since)/hour));
  return {started:true,hours,coins:Math.floor(r.coins*hours),gems:Math.floor(r.gems*hours),full:hours>=capHours,rate:r,capHours};
 }
 function start(p,now=Date.now()){if(p.idle?.since||!Number.isSafeInteger(now)||now<=0)return {ok:false,error:'Coffre déjà lancé.'};const next=normalize(p);next.idle={since:now};return {ok:true,next};}
 function collect(p,now=Date.now()){
  if(!Number.isSafeInteger(now)||now<=0)return {ok:false,error:'Heure invalide.'};
  const next=normalize(p);
  // Horloge reculée : le coffre repart de maintenant, sans rien donner.
  if(!next.idle||now<next.idle.since){next.idle={since:now};return {ok:false,error:'Le coffre commence à se remplir.',next};}
  const g=pending(next,now);
  if(g.coins<1&&g.gems<1)return {ok:false,error:'Le coffre est encore vide.'};
  next.coins+=g.coins;next.gems+=g.gems;next.idle={since:now};
  return {ok:true,next,coins:g.coins,gems:g.gems,hours:g.hours};
 }
 return {capHours,rate,pending,start,collect};
}
