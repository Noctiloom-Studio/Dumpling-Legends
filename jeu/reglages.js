// Profil et réglages : profil Noctiloom (pseudo et photo du compte), musique, effets, sauvegarde (export, import avec
// copie de secours), interface classique. Sans profil Noctiloom, le nom d'invocateur de la sauvegarde reste modifiable ici.
// Les choix de son restent valables pour la session : les mémoriser ajouterait une préférence à la sauvegarde.
import {$,el,etat,regles,enregistrer,toast,CLE_SAUVEGARDE} from './noyau.js';
import {son,reglerMusique,reglerEffets,jouer} from './audio.js';
import {ouvrirFeuille,fermerFeuille} from './ui.js';
import {profilNoctiloom,remplirAvatar,suivreProfil,LIEN_PROFIL} from './profil.js';
import {IMAGES_HEROS} from './noyau.js';

export function ouvrirReglages(){
 const p=etat.profil,note=el('p',{class:'note','aria-live':'polite'});
 const interrupteur=(id,libelle,valeur,change)=>el('label',{class:'reglage',for:id},libelle,el('input',{id,type:'checkbox',class:'interrupteur',checked:valeur||null,onchange:e=>{change(e.target.checked);jouer('tap');}}));
 const nom=el('input',{type:'text',id:'reglage-nom',maxlength:'20',value:p.name,autocomplete:'off'});
 const fichier=el('input',{type:'file',accept:'application/json,.json',hidden:true,onchange:e=>importer(e.target.files?.[0],note)});
 const carte=el('div',{class:'carte-profil'});
 const formNom=el('form',{class:'champ',onsubmit:e=>{e.preventDefault();renommer(nom.value,note);}},el('label',{for:'reglage-nom'},'Nom d’invocateur'),
   el('div',{class:'ligne-boutons'},nom,el('button',{type:'submit',class:'btn btn-laque',style:{flex:'none'}},'Renommer')));
 const dessinerProfil=()=>{
  const n=profilNoctiloom(),chef=p.team[0]||'bao';
  carte.replaceChildren(
   remplirAvatar(el('span',{class:'avatar grand'}),IMAGES_HEROS(chef)),
   el('div',{class:'txt'},
    el('strong',{},n?n.pseudo:p.name),
    el('small',{},n?'Profil Noctiloom : pseudo et photo de ton compte':'Aucun profil Noctiloom sur cet appareil')),
   el('a',{class:'btn btn-or',href:LIEN_PROFIL},n?'Modifier':'Créer'));
  formNom.hidden=!!n;
 };
 dessinerProfil();
 const arreter=suivreProfil(dessinerProfil);
 const corps=el('div',{class:'formulaire'},
  carte,
  el('p',{class:'note'},'Ton pseudo et ta photo se règlent dans la bibliothèque Noctiloom ; en t’y connectant avec ton compte Google, ils te suivent sur tous tes appareils et dans tous les jeux.'),
  formNom,
  interrupteur('reglage-musique','Musique',son.musiqueActive,reglerMusique),
  interrupteur('reglage-effets','Effets sonores',son.effetsActifs,reglerEffets),
  el('div',{class:'champ'},'Sauvegarde',el('div',{class:'ligne-boutons'},
   el('button',{type:'button',class:'btn btn-laque',onclick:()=>exporter(note)},'Exporter'),
   el('button',{type:'button',class:'btn btn-laque',onclick:()=>{jouer('tap');fichier.click();}},'Importer'),fichier)),
  note,
  el('p',{class:'note'},'L’interface classique reste disponible, avec la même sauvegarde.'),
  el('a',{href:'classique.html',class:'btn btn-laque'},'Interface classique'),
  el('p',{class:'note',style:{textAlign:'center',opacity:.7}},'Noctiloom Studio')
 );
 ouvrirFeuille(corps,{titre:'Réglages',classe:'reglages',fermer:arreter});
}
function renommer(valeur,note){
 const v=valeur.trim().slice(0,20);
 if(!v){note.className='note erreur';note.textContent='Choisis un nom d’au moins un caractère.';return;}
 const next=regles.invocation.normalize({...etat.profil,name:v});
 if(enregistrer(next)){jouer('niveau');note.className='note ok';note.textContent='Nom enregistré : '+next.name+'.';}
}
function exporter(note){
 jouer('tap');
 const texte=regles.sauvegarde.encode(etat.profil),url=URL.createObjectURL(new Blob([texte],{type:'application/json'}));
 const d=new Date(),nom=`dumpling-legends-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.json`;
 const a=el('a',{href:url,download:nom});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
 note.className='note ok';note.textContent='Sauvegarde exportée : '+nom+'.';
}
async function importer(f,note){
 if(!f)return;
 if(f.size>regles.sauvegarde.maxLength){note.className='note erreur';note.textContent='Fichier trop volumineux. Aucun changement effectué.';return;}
 const verif=regles.sauvegarde.decode(await f.text());
 if(!verif.ok){note.className='note erreur';note.textContent=verif.error;return;}
 const c=verif.next,heros=Object.keys(c.owned).length,etoiles=Object.values(c.campaign.clears).reduce((a,b)=>a+b,0);
 note.className='note';note.replaceChildren(`Remplacer la progression actuelle par celle de « ${c.name} » (${heros} héros, ${etoiles} étoiles) ? Une copie de secours de la progression actuelle est gardée sur cet appareil. `,
  el('button',{type:'button',class:'btn btn-or',style:{marginTop:'8px',width:'100%'},onclick:()=>{
   const r=regles.sauvegarde.replace(localStorage,CLE_SAUVEGARDE,CLE_SAUVEGARDE+'.backup',etat.profil,c);
   if(!r.ok){note.className='note erreur';note.textContent=r.error;return;}
   enregistrer(r.next);jouer('niveau');fermerFeuille();toast('Progression importée. Bon retour, '+r.next.name+' !');
  }},'Remplacer la progression'));
}
