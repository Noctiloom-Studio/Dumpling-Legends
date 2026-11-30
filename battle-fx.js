'use strict';
// Catalogue purement graphique : aucune règle de combat et aucun état persistant.
const BATTLE_FX_ELEMENTS=Object.freeze({Feu:'fire',Eau:'water',Nature:'nature',Foudre:'lightning',Glace:'ice',Vent:'wind',Terre:'earth',Lune:'moon',Ombre:'shadow'});
const BATTLE_FX_MECHANICS=Object.freeze({flame:'skill',shell:'shield',drain:'skill'});
function battleFxFor(last,hero){
 if(!last||!['hit','skill','heal','shield'].includes(last.kind))return null;
 const element=Object.prototype.hasOwnProperty.call(BATTLE_FX_ELEMENTS,hero?.element)?BATTLE_FX_ELEMENTS[hero.element]:'neutral';
 const mechanic=Object.prototype.hasOwnProperty.call(BATTLE_FX_MECHANICS,hero?.mechanic)&&BATTLE_FX_MECHANICS[hero.mechanic]===last.kind?hero.mechanic:null;
 return {element,kind:last.kind,mechanic,cast:last.kind==='hit'?'attack':'skill'};
}
function battleFxDuration(speed){return 360/([1,2,4].includes(speed)?speed:1);}
