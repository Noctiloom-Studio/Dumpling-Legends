'use strict';
function equipmentCatalog(){return [
 {id:'bamboo-blade',name:'Lame de bambou',slot:'weapon',rarity:'R',bonus:{atk:18}},
 {id:'linen-robe',name:'Tunique de lin',slot:'armor',rarity:'R',bonus:{hp:120,def:10}},
 {id:'jade-charm',name:'Charme de jade',slot:'accessory',rarity:'R',bonus:{spd:5,hp:50}},
 {id:'iron-blade',name:'Lame de fer',slot:'weapon',rarity:'SR',bonus:{atk:36}},
 {id:'mist-armor',name:'Armure des brumes',slot:'armor',rarity:'SR',bonus:{hp:240,def:22}},
 {id:'moon-pendant',name:'Pendentif lunaire',slot:'accessory',rarity:'SR',bonus:{spd:10,hp:100}},
 {id:'celestial-sword',name:'Épée céleste',slot:'weapon',rarity:'SSR',bonus:{atk:65}},
 {id:'dragon-armor',name:'Armure du dragon',slot:'armor',rarity:'SSR',bonus:{hp:420,def:38}},
 {id:'star-talisman',name:'Talisman stellaire',slot:'accessory',rarity:'SSR',bonus:{spd:18,hp:180}},
 {id:'oni-blade',name:'Lame de l’Oni',slot:'weapon',rarity:'SSR',bonus:{atk:82}},
 {id:'jade-shell',name:'Carapace ancestrale',slot:'armor',rarity:'SSR',bonus:{hp:520,def:48}},
 {id:'eclipse-seal',name:'Sceau de l’éclipse',slot:'accessory',rarity:'SSR',bonus:{spd:22,hp:220}}
 ];}
function normalizeEquipment(p,owned){
 const catalog=equipmentCatalog(),items={},equipped={},used={};
 const raw=p.inventory&&typeof p.inventory==='object'?p.inventory:{'bamboo-blade':1,'linen-robe':1,'jade-charm':1};
 for(const item of catalog){const n=raw[item.id];if(Number.isSafeInteger(n)&&n>0)items[item.id]=n;}
 for(const heroId of Object.keys(owned)){const slots={};for(const slot of ['weapon','armor','accessory']){const id=p.equipped?.[heroId]?.[slot];const item=catalog.find(x=>x.id===id&&x.slot===slot);if(item&&(used[id]||0)<(items[id]||0)){slots[slot]=id;used[id]=(used[id]||0)+1;}}equipped[heroId]=slots;}
 return {inventory:items,equipped,...normalizeForge(p,items)};
}
function equipmentBonuses(p,heroId){
 const result={hp:0,atk:0,def:0,spd:0};
 for(const id of Object.values(p.equipped?.[heroId]||{})){const item=equipmentCatalog().find(x=>x.id===id);if(item)for(const [k,v] of Object.entries(forgedBonus(item,p)))result[k]+=v;}
 return result;
}
function createEquipmentSystem(normalize){
 const catalog=equipmentCatalog(),slots={weapon:'Arme',armor:'Armure',accessory:'Accessoire'};
 const get=id=>catalog.find(x=>x.id===id);
 function available(p,id){return Math.max(0,(p.inventory[id]||0)-Object.values(p.equipped).filter(slots=>Object.values(slots).includes(id)).length);}
 function equip(p,heroId,id){const next=normalize(p),item=get(id);if(!item||!next.owned[heroId])return {ok:false,error:'Objet ou héros invalide.'};if(next.equipped[heroId][item.slot]===id)return {ok:false,error:'Cet objet est déjà équipé.'};if(available(next,id)<1)return {ok:false,error:'Aucun exemplaire libre.'};next.equipped[heroId][item.slot]=id;return {ok:true,next};}
 function unequip(p,heroId,slot){const next=normalize(p);if(!next.owned[heroId]||!Object.hasOwn(slots,slot)||!next.equipped[heroId][slot])return {ok:false,error:'Aucun objet à retirer.'};delete next.equipped[heroId][slot];return {ok:true,next};}
 function drop(stage,first){const tier=Math.floor((stage-1)/10),offset=first?(stage-1)%3: (stage+1)%3;return catalog[tier*3+offset];}
 function grant(p,id){if(!get(id))return false;p.inventory[id]=(p.inventory[id]||0)+1;return true;}
 return {catalog,slots,get,available,equip,unequip,drop,grant};
}
