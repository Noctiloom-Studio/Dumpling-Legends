'use strict';
function normalizeCampaign(p){
 const clears={};for(let n=1;n<=30;n++){const v=p.campaign?.clears?.[n];if(!Number.isInteger(v)||v<1||v>3)break;clears[n]=v;}return {campaign:{clears}};
}
function createCampaign(battleEngine,normalize){
 const chapters=[
 {name:'Le village des lanternes',boss:'Le Gardien des lanternes',names:['Le sentier des pétales','Les premiers bandits','Le pont de bambou','Les jardins abandonnés','La patrouille des lanternes','La clairière des esprits','Le marché silencieux','Les ombres du crépuscule','La porte du sanctuaire']},
 {name:'La forêt des brumes',boss:'Le Seigneur des brumes',names:['Sous les bambous','Les racines anciennes','La rivière voilée','Les esprits du bois','Le chemin des lucioles','La grotte des murmures','Les pierres vivantes','Le bois sans lune','Le cœur de la forêt']},
 {name:'Le temple céleste',boss:'Le Dragon céleste',names:['Les marches du ciel','Les sentinelles du vent','Le jardin suspendu','Les piliers de jade','La terrasse des étoiles','Les gardiens du tonnerre','Le sanctuaire de glace','La salle du miroir','Le dernier portail']}
 ];
 const stages=Array.from({length:30},(_,i)=>{const n=i+1,c=Math.floor(i/10),l=i%10+1,boss=l===10;return {id:n,chapter:c+1,level:l,name:boss?chapters[c].boss:chapters[c].names[l-1],boss,count:boss?Math.min(5,c+3):Math.min(5,1+Math.floor((n+1)/3)),repeat:{coins:60+n*12,gems:0},first:{coins:120+n*20,gems:boss?90:30}};});
 const get=id=>stages.find(s=>s.id===id);
 const gear=createEquipmentSystem(normalize);
 function unlocked(p,id){return !!get(id)&&(id===1||!!p.campaign.clears[id-1]);}
 function enemies(id){const s=get(id);if(!s)throw Error('Niveau inconnu');const factor=.55+(id-1)*.067+Math.max(0,id-10)*.008;const pool=battleEngine.enemies;const team=Array.from({length:s.count},(_,i)=>{const h=pool[(i+(id-1)%5)%5];return {...h,id:'stage'+id+'-'+i,hp:Math.round(h.hp*factor),atk:Math.round(h.atk*factor),def:Math.round(h.def*factor),spd:Math.round(h.spd*(.85+id*.008))};});if(s.boss){const h=pool[(s.chapter-1)%pool.length];team[0]={...h,id:'boss'+id,name:s.name,hp:Math.round(1150*factor),atk:Math.round(105*factor),def:Math.round(75*factor),spd:Math.round(80+id),role:s.chapter===1?'Gardien':s.chapter===2?'Mage':'Combattant',gear:s.chapter===1?'shield':s.chapter===2?'hat':'sword'};}return team;}
 function stars(b){if(b.status!=='victory')return 0;const allies=b.units.filter(u=>u.side==='ally');const survivors=allies.filter(u=>u.hp>0).length;return survivors===allies.length?3:survivors>=Math.ceil(allies.length/2)?2:1;}
 function settle(p,id,b){const s=get(id);if(!s||!unlocked(p,id)||!['victory','defeat'].includes(b.status))return {ok:false,error:'Résultat invalide.'};const next=normalize(p);if(b.status==='defeat'){next.battleLosses++;return {ok:true,next,stars:0,coins:0,gems:0,first:false};}const rating=stars(b),first=!next.campaign.clears[id];const coins=s.repeat.coins+(first?s.first.coins:0),gems=first?s.first.gems:0;next.campaign.clears[id]=Math.max(rating,next.campaign.clears[id]||0);next.coins+=coins;next.gems+=gems;next.battleWins++;const item=gear.drop(id,first);gear.grant(next,item.id);return {ok:true,next,stars:rating,coins,gems,first,itemId:item.id};}
 return {chapters,stages,get,unlocked,enemies,stars,settle};
}
