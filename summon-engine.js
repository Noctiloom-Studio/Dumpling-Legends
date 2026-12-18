'use strict';
function createSummonEngine(){
 const heroes=[
 {id:'bao',name:'Bao le Brave',rarity:'R',role:'Gardien',element:'Terre',color:'#f4d5a5',accent:'#bf8050',gear:'shield'},
 {id:'miso',name:'Miso',rarity:'R',role:'Soigneur',element:'Nature',color:'#cce6ad',accent:'#70ad72',gear:'leaf'},
 {id:'nori',name:'Nori',rarity:'R',role:'Assassin',element:'Ombre',color:'#c7c0e8',accent:'#514171',gear:'mask'},
 {id:'suki',name:'Suki',rarity:'R',role:'Archer',element:'Vent',color:'#d7e5a9',accent:'#a6a64d',gear:'bow'},
 {id:'yuzu',name:'Yuzu',rarity:'R',role:'Mage',element:'Feu',color:'#f8d990',accent:'#d77c45',gear:'hat'},
 {id:'mochi',name:'Mochi',rarity:'R',role:'Combattant',element:'Eau',color:'#b8e4ed',accent:'#4793b2',gear:'sword'},
 {id:'sakura',name:'Sakura',rarity:'SR',role:'Soigneur',element:'Nature',color:'#f8c7e4',accent:'#c36b9c',gear:'leaf'},
 {id:'raijin',name:'Raijin',rarity:'SR',role:'Combattant',element:'Foudre',color:'#d7c3f5',accent:'#8561bb',gear:'sword'},
 {id:'kumo',name:'Kumo',rarity:'SR',role:'Gardien',element:'Vent',color:'#e4e9f2',accent:'#7b9fbb',gear:'shield'},
 {id:'haku',name:'Haku',rarity:'SR',role:'Mage',element:'Glace',color:'#bbebf8',accent:'#4d8ec5',gear:'hat'},
 {id:'akari',name:'Akari',rarity:'SSR',role:'Mage',element:'Feu',color:'#ffe2ad',accent:'#d35f57',gear:'hat'},
 {id:'tsuki',name:'Tsuki',rarity:'SSR',role:'Assassin',element:'Lune',color:'#e8d0fa',accent:'#9a6fd0',gear:'mask'}
 ];
 const rates={R:75,SR:20,SSR:5},cost=30,ids=new Set(heroes.map(h=>h.id));
 const integer=(n,fallback)=>Number.isSafeInteger(n)&&n>=0?n:fallback;
 function normalize(p){p=p&&typeof p==='object'?p:{};const owned={};for(const h of heroes){const n=integer(p.owned?.[h.id],0);if(n>0)owned[h.id]=n;}return {name:typeof p.name==='string'?p.name.trim().slice(0,20)||'Invocateur':'Invocateur',level:Math.max(1,integer(p.level,1)),coins:integer(p.coins,1000),gems:integer(p.gems,300),owned,daily:typeof p.daily==='string'?p.daily:'',pulls:integer(p.pulls,0),...normalizeHeroState(p,owned),battleWins:integer(p.battleWins,0),battleLosses:integer(p.battleLosses,0),...normalizeCampaign(p),...normalizeEquipment(p,owned),...normalizeDungeons(p),...normalizeRaids(p),...normalizeMissions(p),...normalizePreferences(p),...normalizeIdle(p)};}
 function draw(rng=Math.random){const roll=rng()*100;const rarity=roll<5?'SSR':roll<25?'SR':'R';const pool=heroes.filter(h=>h.rarity===rarity);return pool[Math.min(pool.length-1,Math.floor(rng()*pool.length))];}
 function summon(p,count,rng=Math.random){if(count!==1&&count!==10)return {ok:false,error:'Nombre de tirages invalide.'};if(p.gems<count*cost)return {ok:false,error:'Cristaux insuffisants.'};const next=normalize(p);next.gems-=count*cost;const results=[];for(let i=0;i<count;i++){const h=draw(rng);const isNew=!next.owned[h.id];next.owned[h.id]=(next.owned[h.id]||0)+1;results.push({id:h.id,isNew});}next.pulls+=count;missionRecord(next,'pulls',count);return {ok:true,next:normalize(next),results};}
 function claim(p,day){if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||p.daily>=day)return {ok:false,error:'Récompense déjà récupérée aujourd’hui.'};const next=normalize(p);next.daily=day;next.gems+=300;return {ok:true,next};}
 return {heroes,rates,cost,normalize,draw,summon,claim};
}
