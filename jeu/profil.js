// Profil Noctiloom : pseudo et photo du joueur, partagés par la bibliothèque Noctiloom (boutique) et ses jeux.
// La connexion au compte Google et la synchronisation se font dans la bibliothèque ; le jeu ne fait que lire le
// profil par le module commun noctiloom-profil.js (jamais le stockage directement) et suit ses changements.
import {el,etat} from './noyau.js';

export const LIEN_PROFIL='../#/profil';
const module=()=>globalThis.NoctiloomProfil;

export function profilNoctiloom(){
 try{return module()?.obtenir()||null;}catch{return null;}
}
// Nom affiché : le pseudo du compte s'il existe, sinon le nom d'invocateur de la sauvegarde.
export const nomJoueur=()=>profilNoctiloom()?.pseudo||etat.profil.name;

// Pastille du joueur : photo du compte, sinon initiale sur la couleur du profil, sinon le héros chef d'équipe.
export function remplirAvatar(noeud,imageChef){
 const p=profilNoctiloom();
 noeud.classList.toggle('initiale',!!p&&!p.photo);
 noeud.style.setProperty('--av',p?.couleur||'');
 if(p&&p.photo&&module()?.photoValide(p.photo)){noeud.dataset.source='photo';noeud.replaceChildren(el('img',{src:p.photo,alt:'',class:'photo'}));}
 else if(p){noeud.dataset.source='initiale';noeud.replaceChildren(el('span',{class:'lettre'},[...p.pseudo][0].toUpperCase()));}
 else{noeud.dataset.source='heros';noeud.replaceChildren(el('img',{src:imageChef,alt:''}));}
 return noeud;
}

// Prévient quand le profil change : ici (événement du module), dans un autre onglet (stockage partagé),
// ou au retour depuis la bibliothèque (page restaurée ou de nouveau visible).
export function suivreProfil(fn){
 const sur=()=>fn(profilNoctiloom());
 const stockage=e=>{if(e.key===null||e.key==='noctiloom:profil')sur();};
 const visible=()=>{if(document.visibilityState==='visible')sur();};
 window.addEventListener('noctiloom:profil',sur);window.addEventListener('storage',stockage);
 window.addEventListener('pageshow',sur);document.addEventListener('visibilitychange',visible);
 return ()=>{window.removeEventListener('noctiloom:profil',sur);window.removeEventListener('storage',stockage);
  window.removeEventListener('pageshow',sur);document.removeEventListener('visibilitychange',visible);};
}
