'use strict';
function normalizeHeroState(p,owned){
 const progress={};
 for(const id of Object.keys(owned)){const v=p.progress?.[id];progress[id]={level:Number.isInteger(v?.level)?Math.min(20,Math.max(1,v.level)):1,rank:Number.isInteger(v?.rank)?Math.min(5,Math.max(1,v.rank)):1};}
 const team=Array.isArray(p.team)?[...new Set(p.team.filter(id=>typeof id==='string'&&Object.hasOwn(owned,id)))].slice(0,5):[];
 return {progress,team};
}
function createHeroSystem(heroes,normalize){
 const roles={Gardien:{hp:1400,atk:78,def:115,spd:72,active:['Rempart','Protège un allié en absorbant une partie des dégâts.'],passive:['Résistance','Défense accrue en combat.']},Soigneur:{hp:900,atk:95,def:65,spd:92,active:['Souffle vital','Restaure les PV de l’allié le plus blessé.'],passive:['Bienveillance','Soins renforcés.']},Assassin:{hp:820,atk:145,def:54,spd:125,active:['Frappe furtive','Inflige de lourds dégâts à une cible.'],passive:['Agilité','Vitesse accrue.']},Archer:{hp:940,atk:130,def:60,spd:110,active:['Flèche précise','Attaque une cible à distance.'],passive:['Précision','Attaque accrue.']},Mage:{hp:850,atk:155,def:52,spd:88,active:['Éclat arcanique','Inflige des dégâts élémentaires.'],passive:['Concentration','Puissance magique accrue.']},Combattant:{hp:1150,atk:120,def:85,spd:85,active:['Assaut','Inflige des dégâts à une cible.'],passive:['Endurance','PV accrus.']}};
 const maxLevel=20,maxRank=5,teamSize=5;
 function stats(id,p){const h=heroes.find(x=>x.id===id);if(!h)return null;const b=roles[h.role],v=p.progress?.[id]||{level:1,rank:1};const multiplier=({R:1,SR:1.15,SSR:1.3}[h.rarity])*(1+(v.level-1)*.07+(v.rank-1)*.12);const gear=equipmentBonuses(p,id);return {hp:Math.round(b.hp*multiplier)+gear.hp,atk:Math.round(b.atk*multiplier)+gear.atk,def:Math.round(b.def*multiplier)+gear.def,spd:Math.round(b.spd*(1+(v.level-1)*.01+(v.rank-1)*.02))+gear.spd,active:b.active,passive:b.passive,level:v.level,rank:v.rank};}
 function power(id,p){const s=stats(id,p);return s?Math.round(s.hp/10+s.atk*2+s.def*2+s.spd):0;}
 function teamPower(p){return p.team.reduce((sum,id)=>sum+power(id,p),0);}
 function levelCost(id,p){return stats(id,p).level*100;}
 function upgrade(p,id){const next=normalize(p);if(!next.owned[id])return {ok:false,error:'Héros non possédé.'};const v=next.progress[id];if(v.level>=maxLevel)return {ok:false,error:'Niveau maximum.'};const cost=levelCost(id,next);if(next.coins<cost)return {ok:false,error:'Pièces insuffisantes.'};next.coins-=cost;v.level++;return {ok:true,next};}
 function promote(p,id){const next=normalize(p);if(!next.owned[id])return {ok:false,error:'Héros non possédé.'};const v=next.progress[id];if(v.rank>=maxRank)return {ok:false,error:'Rang maximum.'};if(next.owned[id]<=1)return {ok:false,error:'Un doublon est nécessaire.'};next.owned[id]--;v.rank++;return {ok:true,next};}
 function toggle(p,id){const next=normalize(p);if(!next.owned[id])return {ok:false,error:'Héros non possédé.'};if(next.team.includes(id))next.team=next.team.filter(x=>x!==id);else{if(next.team.length>=teamSize)return {ok:false,error:'Équipe complète : retire un héros.'};next.team.push(id);}return {ok:true,next};}
 function move(p,id,delta){const next=normalize(p),i=next.team.indexOf(id),j=i+delta;if(![-1,1].includes(delta)||i<0||j<0||j>=next.team.length)return {ok:false,error:'Déplacement impossible.'};[next.team[i],next.team[j]]=[next.team[j],next.team[i]];return {ok:true,next};}
 function auto(p){const next=normalize(p);next.team=heroes.filter(h=>next.owned[h.id]).sort((a,b)=>power(b.id,next)-power(a.id,next)||a.id.localeCompare(b.id)).slice(0,teamSize).map(h=>h.id);return {ok:true,next};}
 return {stats,power,teamPower,levelCost,upgrade,promote,toggle,move,auto,maxLevel,maxRank,teamSize};
}
