// Système visuel commun : cartes de héros et d'objets encadrées par rareté, icônes d'éléments et de rôles,
// panneaux coulissants, onglets, rubans, fiche de préparation au combat.
import {$,el,nombre,etat,regles,herosParId,IMAGES_HEROS,imageUnite,RARETES,ELEMENTS} from './noyau.js';
import {icone} from './icones.js';
import {jouer} from './audio.js';

const C='#2a1436';
const ICONES_ELEMENTS={
 Feu:`<path d="M16 3c2 5 8 7 8 15a8 8 0 0 1-16 0c0-4 2-6 3-8 0 3 1 5 3 5-1-5 0-9 2-12z" fill="#ff7a3d" stroke="${C}" stroke-width="2" stroke-linejoin="round"/><path d="M16 15c2 2 4 3 4 6a4 4 0 0 1-8 0c0-2 2-3 4-6z" fill="#ffe08a"/>`,
 Eau:`<path d="M16 3c5 7 9 12 9 17a9 9 0 0 1-18 0c0-5 4-10 9-17z" fill="#4fb0f5" stroke="${C}" stroke-width="2"/><path d="M11 19a5 5 0 0 0 4 6" stroke="#dff6ff" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
 Nature:`<path d="M6 26C6 12 14 5 27 5c0 13-7 21-21 21z" fill="#78d05e" stroke="${C}" stroke-width="2" stroke-linejoin="round"/><path d="M7 25 20 12" stroke="#2f6b3a" stroke-width="2" stroke-linecap="round"/>`,
 Foudre:`<path d="M18 2 6 18h8l-3 12 13-17h-8z" fill="#ffd23a" stroke="${C}" stroke-width="2" stroke-linejoin="round"/>`,
 Glace:`<g stroke="${C}" stroke-width="5" stroke-linecap="round"><path d="M16 3v26M5 9.5l22 13M5 22.5l22-13"/></g><g stroke="#bff0ff" stroke-width="2.6" stroke-linecap="round"><path d="M16 3v26M5 9.5l22 13M5 22.5l22-13"/></g>`,
 Vent:`<path d="M4 12h15a4 4 0 1 0-4-4M4 18h20a4 4 0 1 1-4 4M4 24h9" fill="none" stroke="${C}" stroke-width="5" stroke-linecap="round"/><path d="M4 12h15a4 4 0 1 0-4-4M4 18h20a4 4 0 1 1-4 4M4 24h9" fill="none" stroke="#9ff0c8" stroke-width="2.6" stroke-linecap="round"/>`,
 Terre:`<path d="M3 26 12 9l5 8 4-5 8 14z" fill="#d39a5a" stroke="${C}" stroke-width="2" stroke-linejoin="round"/><path d="M12 9l-3 6 3-1 2 2" fill="#fff0c8"/>`,
 Lune:`<path d="M21 4a12 12 0 1 0 7 19A10 10 0 0 1 21 4z" fill="#c7aaff" stroke="${C}" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13" r="1.6" fill="#fff"/><circle cx="15" cy="21" r="1.2" fill="#fff"/>`,
 Ombre:`<circle cx="16" cy="16" r="12" fill="#3a2160" stroke="${C}" stroke-width="2"/><path d="M6 16q10-10 20 0-10 10-20 0z" fill="#b07aff"/><circle cx="16" cy="16" r="3.5" fill="#1a0d2e"/>`
};
const ICONES_ROLES={
 Gardien:`<path d="M16 3 27 7v8c0 7-5 12-11 14C10 27 5 22 5 15V7z" fill="#8fb4d8" stroke="${C}" stroke-width="2" stroke-linejoin="round"/><path d="M16 7v18" stroke="#fff3" stroke-width="3"/>`,
 Soigneur:`<path d="M12 4h8v8h8v8h-8v8h-8v-8H4v-8h8z" fill="#8ff0a4" stroke="${C}" stroke-width="2" stroke-linejoin="round"/>`,
 Assassin:`<path d="M24 3 12 18l3 3L28 7z" fill="#e8eef7" stroke="${C}" stroke-width="2" stroke-linejoin="round"/><path d="M10 17l6 6M5 27l7-7" stroke="${C}" stroke-width="4" stroke-linecap="round"/><path d="M5 27l7-7" stroke="#9a66e0" stroke-width="2" stroke-linecap="round"/>`,
 Archer:`<path d="M7 4q16 12 0 24" fill="none" stroke="${C}" stroke-width="4"/><path d="M7 4q16 12 0 24" fill="none" stroke="#d39a5a" stroke-width="2"/><path d="M7 4v24" stroke="#fff1d6" stroke-width="1.4"/><path d="M5 16h22l-4-3m4 3-4 3" stroke="${C}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
 Mage:`<path d="M9 29 21 8" stroke="${C}" stroke-width="4" stroke-linecap="round"/><path d="M9 29 21 8" stroke="#c98a4a" stroke-width="2" stroke-linecap="round"/><path d="M22 2l2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2z" fill="#ffd85e" stroke="${C}" stroke-width="1.6" stroke-linejoin="round"/>`,
 Combattant:`<path d="M6 26 22 6h4v4L10 26z" fill="#e8eef7" stroke="${C}" stroke-width="2" stroke-linejoin="round"/><path d="M4 22l6 6" stroke="#c98a4a" stroke-width="4" stroke-linecap="round"/>`,
 Boss:`<path d="M4 9l5 3 3-7 4 6 4-6 3 7 5-3-3 17H7z" fill="#d9483b" stroke="${C}" stroke-width="2" stroke-linejoin="round"/>`
};
export const iconeElement=(e,classe='ico')=>`<svg class="${classe}" viewBox="0 0 32 32" aria-hidden="true">${ICONES_ELEMENTS[e]||''}</svg>`;
export const iconeRole=(r,classe='ico')=>`<svg class="${classe}" viewBox="0 0 32 32" aria-hidden="true">${ICONES_ROLES[r]||''}</svg>`;
export const etoiles=(n,max=5)=>'<span class="etoiles-rang">'+'★'.repeat(n)+'<i>'+'★'.repeat(Math.max(0,max-n))+'</i></span>';
const coins=()=>el('span',{class:'coins','aria-hidden':'true'},el('i'),el('i'),el('i'),el('i'));

// Carte de héros encadrée (rareté), avec élément, rôle, niveau et rang.
export function carteHeros(h,{taille='',sur=null,attrs={}}={}){
 const p=etat.profil,possede=!!p.owned[h.id],v=p.progress[h.id],r=RARETES[h.rarity],e=ELEMENTS[h.element]||ELEMENTS.Terre;
 const n=el('button',{type:'button',class:'carte-h '+taille+(possede?'':' absente')+(p.team.includes(h.id)?' en-equipe':''),'data-heros':h.id,'data-rarete':h.rarity,style:{'--el':e.css},
  'aria-label':h.name+' '+h.rarity+(possede?`, niveau ${v.level}`:', non obtenu')+(p.team.includes(h.id)?', dans l’équipe':''),...attrs},
  el('span',{class:'fond'}),
  el('img',{src:IMAGES_HEROS(h.id),alt:'',loading:'lazy',draggable:'false'}),
  el('span',{class:'voile'}),
  coins(),
  el('span',{class:'badge-el',html:iconeElement(h.element)}),
  el('span',{class:'rar'},h.rarity),
  el('span',{class:'pied'},el('b',{},h.name),possede?el('span',{class:'ligne',html:`<span class="niv">Niv. ${v.level}</span>${etoiles(v.rank)}`}):el('span',{class:'ligne'},'Au sanctuaire'))
 );
 if(sur)n.addEventListener('click',sur);
 return n;
}
// Vignette d'objet encadrée.
export function carteObjet(item,{quantite=null,niveau=0,sur=null,classe=''}={}){
 const n=el('button',{type:'button',class:'carte-o '+classe,'data-objet':item.id,'data-rarete':item.rarity,'aria-label':item.name+(niveau?' +'+niveau:'')+(quantite!=null?', ×'+quantite:'')},
  el('span',{class:'fond'}),el('img',{src:'assets/equipment/'+item.id+'.webp',alt:'',loading:'lazy',draggable:'false'}),coins(),
  niveau?el('span',{class:'forge'},'+'+niveau):null,quantite!=null?el('span',{class:'qte'},'×'+quantite):null);
 if(sur)n.addEventListener('click',sur);
 return n;
}
export const NOMS_STATS={hp:'PV',atk:'ATQ',def:'DÉF',spd:'VIT'};
export const texteBonus=b=>Object.entries(b).map(([k,v])=>NOMS_STATS[k]+' +'+nombre(v)).join(' · ');

// Panneau coulissant depuis le bas, fermé par le fond, le bouton ou Échap.
export function ouvrirFeuille(contenu,{titre='',classe=''}={}){
 fermerFeuille(true);
 const fond=el('div',{class:'feuille-fond',onclick:e=>{if(e.target===fond)fermerFeuille();}});
 const boite=el('section',{class:'feuille-m cadre '+classe,role:'dialog','aria-modal':'true','aria-label':titre||'Détails'},
  titre?el('header',{class:'ruban'},el('span',{},titre)):null,
  el('button',{type:'button',class:'fermer','aria-label':'Fermer',onclick:()=>{jouer('tap');fermerFeuille();}},'×'),
  el('div',{class:'corps defile'},contenu));
 fond.append(boite);$('#ui').append(fond);
 fond.animate([{opacity:0},{opacity:1}],{duration:180});
 boite.animate([{translate:'0 100%'},{translate:'0 -10px',offset:.75},{translate:'0 0'}],{duration:340,easing:'cubic-bezier(.2,.9,.3,1)'});
 const echap=e=>{if(e.key==='Escape')fermerFeuille();};document.addEventListener('keydown',echap);fond.echap=echap;
 boite.querySelector('.fermer').focus({preventScroll:true});
 jouer('ouvrir');
 return boite;
}
export function fermerFeuille(immediat=false){
 const f=$('#ui .feuille-fond');if(!f)return;
 document.removeEventListener('keydown',f.echap);
 if(immediat){f.remove();return;}
 f.querySelector('.feuille-m').animate([{translate:'0 0'},{translate:'0 100%'}],{duration:200,easing:'ease-in',fill:'forwards'});
 f.animate([{opacity:1},{opacity:0}],{duration:200,fill:'forwards'}).finished.then(()=>f.remove());
}
export const feuilleOuverte=()=>!!$('#ui .feuille-fond');

export function onglets(liste,actif,changer){
 return el('div',{class:'onglets',role:'tablist'},...liste.map(([id,texte,pastille])=>el('button',{type:'button',role:'tab','aria-selected':id===actif?'true':'false',onclick:()=>{if(id!==actif){jouer('tap');changer(id);}}},texte,pastille?el('i',{class:'pastille','aria-hidden':'true'}):null)));
}
export const jauge=(v,max,classe='')=>el('span',{class:'jauge-p '+classe},el('i',{style:{width:Math.min(100,v/max*100)+'%'}}),el('b',{},nombre(Math.min(v,max))+' / '+nombre(max)));

// Avantage élémentaire de l'équipe contre une formation adverse.
export function avantage(ennemis){
 const equipe=etat.profil.team.map(herosParId).filter(Boolean);let pour=0,contre=0;
 for(const h of equipe)for(const e of ennemis){const a=regles.combat.affinity(h.element,e.element);if(a>1)pour++;else if(a<1)contre++;}
 return pour>contre?'pour':contre>pour?'contre':'neutre';
}
const puissanceUnite=h=>Math.round(h.hp/10+h.atk*2+h.def*2+h.spd);

// Fiche de préparation commune (Aventure, donjons, raids).
export function ficheCombat({titre,meta,ennemis,gains,lancer,retour,boss=false}){
 const p=etat.profil,nous=regles.heros.teamPower(p),eux=ennemis.reduce((t,h)=>t+puissanceUnite(h),0);
 const av=avantage(ennemis),sansEquipe=!p.team.length;
 const ratio=eux/Math.max(1,nous),couleur=ratio>1.15?'danger':ratio>.85?'egal':'facile';
 return el('div',{class:'feuille cadre fiche-combat'},
  el('header',{class:'ruban'},el('span',{},titre)),
  el('p',{class:'meta'},meta),
  el('div',{class:'face-a-face'},
   el('div',{class:'camp nous'},...p.team.slice(0,5).map(id=>el('img',{src:IMAGES_HEROS(id),alt:herosParId(id).name}))),
   el('span',{class:'vs'},'VS'),
   el('div',{class:'camp eux'},...ennemis.map((h,i)=>el('span',{class:'adv'+(boss&&i===0?' boss':'')},el('img',{src:imageUnite(h),alt:h.name}),el('i',{html:iconeElement(h.element)}))))),
  el('div',{class:'jauges-puissance'},
   el('span',{},'Ton équipe',el('b',{},nombre(nous))),
   el('span',{class:'av '+av},av==='pour'?'Avantage élémentaire':av==='contre'?'Éléments défavorables':'Éléments neutres'),
   el('span',{class:'droite'},'Adversaires',el('b',{class:couleur},nombre(eux)))),
  el('div',{class:'gains'},...gains.filter(Boolean)),
  el('div',{class:'ligne-actions'},
   el('button',{type:'button',class:'btn btn-laque',onclick:()=>{jouer('tap');retour();}},'Équipe'),
   el('button',{type:'button',class:'btn btn-or','data-action':'combattre',disabled:sansEquipe||null,onclick:()=>{jouer('ouvrir');lancer();}},sansEquipe?'Forme ton équipe':'Combattre'))
 );
}
export const gain=(ic,texte,note)=>el('span',{class:'gain',html:icone(ic)+texte+(note?` <small>${note}</small>`:'')});
export const gainObjet=item=>el('span',{class:'gain objet-g','data-rarete':item.rarity},el('img',{src:'assets/equipment/'+item.id+'.webp',alt:''}),item.name);
