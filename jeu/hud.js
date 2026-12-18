// Éléments d'interface communs : barre du joueur, ressources, navigation du bas, gains qui s'envolent.
import {$,$$,el,nombre,compter,etat,regles,jourLocal,herosParId,IMAGES_HEROS,allerA,animer,ease} from './noyau.js';
import {icone} from './icones.js';
import {jouer} from './audio.js';
import {ouvrirReglages} from './reglages.js';

export const cadeauDisponible=()=>!(etat.profil.daily>=jourLocal());
const chef=()=>{const p=etat.profil,id=p.team[0]||Object.keys(p.owned)[0]||'bao';return herosParId(id)?id:'bao';};

export function barreHaut(){
 const p=etat.profil;
 return el('div',{class:'barre-haut'},
  el('div',{class:'joueur'},el('span',{class:'avatar'},el('img',{src:IMAGES_HEROS(chef()),alt:'','data-avatar':''})),
   el('span',{},el('b',{'data-nom':''},p.name),el('small',{},'Niveau ',el('span',{'data-niveau':''},p.level)))),
  el('div',{class:'ressources'},
   el('span',{class:'ressource','data-ressource':'coins',title:'Pièces',html:icone('piece')+`<span data-valeur="${p.coins}">${nombre(p.coins)}</span>`}),
   el('span',{class:'ressource','data-ressource':'gems',title:'Cristaux',html:icone('cristal')+`<span data-valeur="${p.gems}">${nombre(p.gems)}</span>`}))
 );
}
export function majBarreHaut(){
 const p=etat.profil;
 for(const n of $$('[data-ressource=coins] span'))compter(n,p.coins);
 for(const n of $$('[data-ressource=gems] span'))compter(n,p.gems);
 for(const n of $$('[data-nom]'))n.textContent=p.name;
 for(const n of $$('[data-avatar]'))n.src=IMAGES_HEROS(chef());
}

export function navBas(actif){
 const onglet=(id,texte,ic,action)=>el('button',{type:'button',class:'onglet','data-onglet':id,'aria-current':actif===id?'page':null,html:icone(ic)+`<span>${texte}</span>`,onclick:()=>{jouer('tap');action();}});
 const assez=etat.profil.gems>=regles.invocation.cost*10||cadeauDisponible();
 const inv=onglet('invocation','Invocation','invocation',()=>allerA('invocation'));
 if(assez)inv.append(el('i',{class:'pastille','aria-hidden':'true'}));
 return el('nav',{class:'nav-bas','aria-label':'Navigation'},
  onglet('heros','Héros','heros',()=>allerA('heros')),
  onglet('equipe','Équipe','equipe',()=>allerA('heros',{onglet:'equipe'})),
  el('button',{type:'button',class:'onglet aventure','data-onglet':'aventure',onclick:()=>{jouer('ouvrir');allerA('campagne');}},el('span',{class:'disque',html:icone('aventure')}),el('span',{},'Aventure')),
  inv,
  onglet('menu','Réglages','reglages',()=>ouvrirReglages())
 );
}

// Des pictogrammes jaillissent d'un point et filent vers le compteur correspondant.
export function volerVers(source,ic,n=8){
 const cible=$((ic==='cristal'?'[data-ressource=gems]':'[data-ressource=coins]'));
 if(!source||!cible)return;
 const ui=$('#ui').getBoundingClientRect(),a=source.getBoundingClientRect(),b=cible.getBoundingClientRect();
 for(let i=0;i<n;i++){
  const v=el('span',{class:'volant',html:icone(ic),style:{position:'absolute',width:'28px',height:'28px',left:'0',top:'0',zIndex:40,pointerEvents:'none'}});
  $('#ui').append(v);
  const x0=a.left+a.width/2-ui.left-14,y0=a.top+a.height/2-ui.top-14,x1=b.left+12-ui.left-14,y1=b.top+b.height/2-ui.top-14;
  const ex=x0+(Math.random()-.5)*120,ey=y0-40-Math.random()*80;
  animer(780,t=>{
   const u=1-t,x=u*u*x0+2*u*t*ex+t*t*x1,y=u*u*y0+2*u*t*ey+t*t*y1;
   v.style.transform=`translate(${x}px,${y}px) scale(${1.2-.5*t})`;
  },{ease:ease.inOutCubic,delai:i*60,reel:true}).then(()=>{v.remove();jouer('piece');cible.animate([{scale:1},{scale:1.15},{scale:1}],{duration:180});});
 }
}
