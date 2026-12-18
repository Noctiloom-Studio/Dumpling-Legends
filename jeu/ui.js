// Système visuel commun : cartes de héros et d'objets encadrées par rareté, icônes d'éléments et de rôles,
// panneaux coulissants, onglets, rubans, fiche de préparation au combat.
import {$,el,nombre,etat,regles,herosParId,IMAGES_HEROS,imageUnite,RARETES,ELEMENTS} from './noyau.js';
import {icone} from './icones.js';
import {jouer} from './audio.js';

const sansAccent=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const iconeElement=(e,classe='ico')=>icone('el-'+sansAccent(e),classe);
export const iconeRole=(r,classe='ico')=>icone('role-'+sansAccent(r),classe);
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
export function ouvrirFeuille(contenu,{titre='',classe='',fermer=null}={}){
 fermerFeuille(true);
 const fond=el('div',{class:'feuille-fond',onclick:e=>{if(e.target===fond)fermerFeuille();}});
 const boite=el('section',{class:'feuille-m cadre '+classe,role:'dialog','aria-modal':'true','aria-label':titre||'Détails'},
  titre?el('header',{class:'ruban'},el('span',{},titre)):null,
  el('button',{type:'button',class:'fermer','aria-label':'Fermer',onclick:()=>{jouer('tap');fermerFeuille();}},'×'),
  el('div',{class:'corps defile'},contenu));
 fond.append(boite);$('#ui').append(fond);
 fond.animate([{opacity:0},{opacity:1}],{duration:180});
 boite.animate([{translate:'0 100%'},{translate:'0 -10px',offset:.75},{translate:'0 0'}],{duration:340,easing:'cubic-bezier(.2,.9,.3,1)'});
 const echap=e=>{if(e.key==='Escape')fermerFeuille();};document.addEventListener('keydown',echap);fond.echap=echap;fond.quandFermee=fermer;
 boite.querySelector('.fermer').focus({preventScroll:true});
 jouer('ouvrir');
 return boite;
}
export function fermerFeuille(immediat=false){
 const f=$('#ui .feuille-fond');if(!f)return;
 document.removeEventListener('keydown',f.echap);
 try{f.quandFermee?.();}catch{}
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
