'use strict';
function dungeonDefinitions(){return [
 {id:'forge',name:'La Forge oubliée',slot:'weapon',label:'Armes',formation:[0,2,3,1,0],prefix:'Forgeron'},
 {id:'jade',name:'La Citadelle de jade',slot:'armor',label:'Armures',formation:[0,0,4,2,0],prefix:'Sentinelle'},
 {id:'moon',name:'Le Sanctuaire lunaire',slot:'accessory',label:'Accessoires',formation:[1,3,4,1,3],prefix:'Esprit lunaire'},
 {id:'treasure',name:'La Caverne des trésors',slot:null,label:'Pièces d’or',formation:[2,3,0,2,4],prefix:'Pillard'}
 ];}
function normalizeDungeons(p){const clears={};for(const d of dungeonDefinitions()){const list={};for(let level=1;level<=5;level++){const v=p.dungeons?.clears?.[d.id]?.[level];if(!Number.isInteger(v)||v<1||v>3)break;list[level]=v;}clears[d.id]=list;}return {dungeons:{clears}};}
function createDungeons(battleEngine,normalize){
 const definitions=dungeonDefinitions(),gear=createEquipmentSystem(normalize),difficulties=['Initiation','Normal','Difficile','Expert','Maître'];
 function get(id,level){const d=definitions.find(x=>x.id===id);if(!d||!Number.isInteger(level)||level<1||level>5)return null;return {...d,level,difficulty:difficulties[level-1],count:level===1?2:level===2?3:level===3?4:5,coins:d.slot?80+level*45:180+level*150,firstGems:level===5?60:20,rarity:['R','R','SR','SR','SSR'][level-1],boss:level===5};}
 function unlocked(p,id,level){return !!get(id,level)&&(level===1||!!p.dungeons.clears[id][level-1]);}
 function enemies(id,level){const d=get(id,level);if(!d)throw Error('Donjon inconnu');const factor=[.65,.95,1.35,1.85,2.4][level-1];return d.formation.slice(0,d.count).map((idx,i)=>{const h=battleEngine.enemies[idx],boss=d.boss&&i===0;return {...h,id:id+'-'+level+'-'+i,name:boss?'Maître '+d.prefix.toLowerCase():d.prefix+' '+(i+1),hp:Math.round(h.hp*factor*(boss?1.8:1)),atk:Math.round(h.atk*factor*(boss?1.15:1)),def:Math.round(h.def*factor),spd:Math.round(h.spd*(.9+level*.045))};});}
 function reward(p,id,level){const d=get(id,level);if(!d)return null;const first=!p.dungeons.clears[id][level];return {first,coins:d.coins,gems:first?d.firstGems:0,itemId:d.slot?gear.catalog.find(x=>x.slot===d.slot&&x.rarity===d.rarity).id:null};}
 function settle(p,id,level,b){if(!unlocked(p,id,level)||!['victory','defeat'].includes(b.status))return {ok:false,error:'Résultat invalide.'};const next=normalize(p);if(b.status==='defeat'){next.battleLosses++;return {ok:true,next,stars:0,coins:0,gems:0,first:false};}const allies=b.units.filter(u=>u.side==='ally'),alive=allies.filter(u=>u.hp>0).length;if(!alive)return {ok:false,error:'Victoire invalide.'};const stars=alive===allies.length?3:alive>=Math.ceil(allies.length/2)?2:1,r=reward(next,id,level);next.dungeons.clears[id][level]=Math.max(stars,next.dungeons.clears[id][level]||0);next.coins+=r.coins;next.gems+=r.gems;next.battleWins++;if(r.itemId)gear.grant(next,r.itemId);return {ok:true,next,stars,...r};}
 return {definitions,difficulties,get,unlocked,enemies,reward,settle};
}
