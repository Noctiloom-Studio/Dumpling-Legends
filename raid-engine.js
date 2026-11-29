'use strict';
function raidDefinitions(){return [
{id:'oni',name:'Oni de cendre',element:'Feu',mechanic:'flame',description:'Tempête de cendres : frappe tous les héros vivants.',itemId:'oni-blade',color:'#e4a38c',accent:'#a74b43',gear:'sword'},
{id:'turtle',name:'Tortue de jade',element:'Terre',mechanic:'shell',description:'Carapace ancestrale : crée un puissant bouclier sur elle-même.',itemId:'jade-shell',color:'#b8d5a1',accent:'#588966',gear:'shield'},
{id:'moon-dragon',name:'Dragon de la lune',element:'Lune',mechanic:'drain',description:'Éclipse : frappe le héros le plus affaibli et récupère des PV.',itemId:'eclipse-seal',color:'#d6c3ef',accent:'#8261b2',gear:'hat'}];}
function normalizeRaids(p){const clears={};for(const d of raidDefinitions()){const list={};for(let l=1;l<=3;l++){const n=p.raids?.clears?.[d.id]?.[l];if(!Number.isInteger(n)||n<1||n>3)break;list[l]=n;}clears[d.id]=list;}return {raids:{clears}};}
function createRaids(normalize){
 const definitions=raidDefinitions(),gear=createEquipmentSystem(normalize),difficulties=['Éveil','Héroïque','Mythique'];
 function get(id,level){const d=definitions.find(x=>x.id===id);if(!d||!Number.isInteger(level)||level<1||level>3)return null;return {...d,level,difficulty:difficulties[level-1],boss:true,count:1,coins:[350,650,1100][level-1],firstGems:[30,60,120][level-1]};}
 function unlocked(p,id,level){return !!get(id,level)&&(level===1||!!p.raids.clears[id][level-1]);}
 function enemies(id,level){const d=get(id,level);if(!d)throw Error('Raid inconnu');const f=[1,1.7,2.55][level-1];const stats={flame:[2800,115,55,84],shell:[3300,100,95,72],drain:[3000,120,65,91]}[d.mechanic];return [{...d,id:'raid-'+id,role:'Boss',hp:Math.round(stats[0]*f),atk:Math.round(stats[1]*f),def:Math.round(stats[2]*f),spd:stats[3]}];}
 function reward(p,id,level){const d=get(id,level);if(!d)return null;const first=!p.raids.clears[id][level];return {first,coins:d.coins,gems:first?d.firstGems:0,itemId:level===3?d.itemId:null};}
 function settle(p,id,level,b){if(!unlocked(p,id,level)||!['victory','defeat'].includes(b.status))return {ok:false,error:'Résultat invalide.'};const next=normalize(p);if(b.status==='defeat'){next.battleLosses++;return {ok:true,next,stars:0,coins:0,gems:0,first:false};}const a=b.units.filter(u=>u.side==='ally'),live=a.filter(u=>u.hp>0).length;if(!live)return {ok:false,error:'Victoire invalide.'};const stars=live===a.length?3:live>=Math.ceil(a.length/2)?2:1,r=reward(next,id,level);next.raids.clears[id][level]=Math.max(stars,next.raids.clears[id][level]||0);next.coins+=r.coins;next.gems+=r.gems;next.battleWins++;if(r.itemId)gear.grant(next,r.itemId);return {ok:true,next,stars,...r};}
 return {definitions,difficulties,get,unlocked,enemies,reward,settle};
}
