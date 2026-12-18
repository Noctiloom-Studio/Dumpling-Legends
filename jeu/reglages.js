// Réglages : musique, effets sonores, accès à l'interface classique (forge, inventaire, donjons, raids, missions).
// Les choix de son restent valables pour la session : les mémoriser ajouterait une préférence à la sauvegarde.
import {$,el} from './noyau.js';
import {son,reglerMusique,reglerEffets,jouer} from './audio.js';

export function ouvrirReglages(){
 let d=$('#reglages');
 if(!d){d=el('dialog',{id:'reglages','aria-labelledby':'reglages-titre'});document.body.append(d);}
 const interrupteur=(id,libelle,valeur,change)=>el('label',{class:'reglage',for:id},libelle,el('input',{id,type:'checkbox',class:'interrupteur',checked:valeur||null,onchange:e=>{change(e.target.checked);jouer('tap');}}));
 d.replaceChildren(el('div',{class:'panneau'},
  el('h2',{id:'reglages-titre',class:'titre-or'},'Réglages'),
  interrupteur('reglage-musique','Musique',son.musiqueActive,reglerMusique),
  interrupteur('reglage-effets','Effets sonores',son.effetsActifs,reglerEffets),
  el('p',{},'Forge, inventaire, donjons, raids et missions restent disponibles dans l’interface classique, avec la même sauvegarde.'),
  el('a',{href:'classique.html',class:'btn btn-laque'},'Interface classique'),
  el('button',{type:'button',class:'btn btn-or',onclick:()=>d.close()},'Fermer')
 ));
 if(!d.open)d.showModal();
}
