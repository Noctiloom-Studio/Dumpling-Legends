// Éléments d'interface communs : barre du joueur, ressources, navigation du bas, gains qui s'envolent.
import {$,$$,el,nombre,compter,etat,regles,jourLocal,herosParId,IMAGES_HEROS,allerA,animer,ease,sceneCourante} from './noyau.js';
import {nomJoueur,remplirAvatar,suivreProfil} from './profil.js';
import {icone} from './icones.js';
import {jouer} from './audio.js';
import {ouvrirReglages} from './reglages.js';

export const cadeauDisponible=()=>!(etat.profil.daily>=jourLocal());
const chef=()=>{const p=etat.profil,id=p.team[0]||Object.keys(p.owned)[0]||'bao';return herosParId(id)?id:'bao';};
export function nombreMissionsPretes(p=etat.profil){const m=regles.missions,j=jourLocal();return m.definitions.filter(d=>!m.claimed(p,d,j)&&m.progress(p,d,j)>=d.target).length;}
export const invocationPossible=(p=etat.profil)=>p.gems>=regles.invocation.cost*10||cadeauDisponible();
export const forgePossible=(p=etat.profil)=>regles.equipement.catalog.some(i=>regles.forge.quote(p,i.id)?.can);

export function barreHaut(){
 const p=etat.profil;
 const ressource=(cle,ic,titre,valeur,vers)=>el('span',{class:'ressource','data-ressource':cle,title:titre},
  el('span',{html:icone(ic)}),el('span',{'data-valeur':valeur},nombre(valeur)),
  el('button',{type:'button',class:'plus','aria-label':titre+' : en obtenir',onclick:()=>{jouer('tap');if(sceneCourante()!==vers)allerA(vers);}},'+'));
 return el('div',{class:'barre-haut'},
  el('button',{type:'button',class:'joueur','aria-label':'Profil et réglages',onclick:()=>{jouer('tap');ouvrirReglages();}},
   remplirAvatar(el('span',{class:'avatar','data-avatar':''}),IMAGES_HEROS(chef())),
   el('span',{},el('b',{'data-nom':''},nomJoueur()),el('small',{},'Puissance ',el('span',{'data-puissance-hud':''},nombre(regles.heros.teamPower(p)))))),
  el('div',{class:'ressources'},
   ressource('coins','piece','Pièces',p.coins,'modes'),
   ressource('gems','cristal','Cristaux',p.gems,'invocation'))
 );
}
// Le profil Noctiloom (pseudo, photo) peut changer dans la bibliothèque pendant la partie.
suivreProfil(()=>{if(etat.profil)majBarreHaut();});
export function majBarreHaut(){
 const p=etat.profil;
 for(const n of $$('[data-ressource=coins] [data-valeur]'))compter(n,p.coins);
 for(const n of $$('[data-ressource=gems] [data-valeur]'))compter(n,p.gems);
 for(const n of $$('[data-nom]'))n.textContent=nomJoueur();
 for(const n of $$('[data-avatar]'))remplirAvatar(n,IMAGES_HEROS(chef()));
 for(const n of $$('[data-puissance-hud]'))n.textContent=nombre(regles.heros.teamPower(p));
 majPastillesNav();
}

export function navBas(actif){
 const onglet=(id,texte,ic,vers)=>el('button',{type:'button',class:'onglet','data-onglet':id,'aria-current':actif===id?'page':null,html:icone(ic)+`<span>${texte}</span>`,onclick:()=>{jouer('tap');if(sceneCourante()!==vers||actif!==id)allerA(vers);}});
 const nav=el('nav',{class:'nav-bas','aria-label':'Navigation'},
  onglet('heros','Héros','heros','heros'),
  onglet('sac','Sac','sac','sac'),
  el('button',{type:'button',class:'onglet aventure','data-onglet':'aventure','aria-current':actif==='aventure'?'page':null,onclick:()=>{jouer('ouvrir');allerA('modes');}},el('span',{class:'disque',html:icone('aventure')}),el('span',{},'Combats')),
  onglet('invocation','Invocation','invocation','invocation'),
  onglet('missions','Missions','missions','missions')
 );
 setTimeout(majPastillesNav,0);
 return nav;
}
export function majPastillesNav(){
 const etats={invocation:invocationPossible(),missions:nombreMissionsPretes()>0,sac:forgePossible()};
 for(const n of $$('.nav-bas .onglet[data-onglet]')){
  const actif=etats[n.dataset.onglet],p=n.querySelector(':scope>.pastille');
  if(actif&&!p)n.append(el('i',{class:'pastille','aria-hidden':'true'}));else if(!actif&&p)p.remove();
 }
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
