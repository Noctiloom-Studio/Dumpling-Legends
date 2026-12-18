// Aventure : bandeau du chapitre, chemin de dix étapes jusqu'au boss, fiche de l'étape choisie.
import {declarerScene,allerA,$,el,nombre,etat,regles,herosParId,IMAGES_HEROS,imageUnite,ecouter} from './noyau.js';
import {jouer,jouerMusique} from './audio.js';
import {icone} from './icones.js';
import {majBarreHaut} from './hud.js';

const BANDEAUX=['assets/ui/adventure-lanterns-illustration.webp','assets/ui/adventure-mist-illustration.webp','assets/ui/adventure-celestial-illustration.webp'];
const POSITIONS=[50,72,30,66,34,70,30,64,40,50];
const PAS=104;
let chapitre=1,choisie=null,desabonner=[];

export function prochaineEtape(p=etat.profil){const c=regles.campagne;for(const s of c.stages)if(c.unlocked(p,s.id)&&!p.campaign.clears[s.id])return s.id;return c.stages.length;}
export const puissanceEquipe=(p=etat.profil)=>regles.heros.teamPower(p);
export function puissanceAdverse(id){return regles.campagne.enemies(id).reduce((t,h)=>t+Math.round(h.hp/10+h.atk*2+h.def*2+h.spd),0);}

declarerScene('campagne',{
 async entrer({etape}={}){
  jouerMusique('village');
  const id=etape||prochaineEtape();
  chapitre=regles.campagne.get(id)?.chapter||1;choisie=id;
  $('#ecran-campagne').hidden=false;
  dessiner();
  desabonner.push(ecouter('profil',majBarreHaut));
 },
 async sortir(){for(const d of desabonner)d();desabonner=[];const e=$('#ecran-campagne');e.hidden=true;e.replaceChildren();}
});

function dessiner(){
 const p=etat.profil,c=regles.campagne,ch=c.chapters[chapitre-1];
 const etapes=c.stages.filter(s=>s.chapter===chapitre);
 const hauteur=etapes.length*PAS+60;
 const chemin=el('div',{class:'chemin defile'});
 const piste=el('div',{style:{position:'relative',height:hauteur+'px'}});
 const pts=etapes.map((s,i)=>({x:POSITIONS[i],y:hauteur-50-i*PAS,s}));
 const d=pts.map((q,i)=>i?`S ${(pts[i-1].x+q.x)/2+(i%2?12:-12)} ${(pts[i-1].y+q.y)/2} ${q.x} ${q.y}`:`M ${q.x} ${q.y}`).join(' ');
 piste.innerHTML=`<svg class="trace" viewBox="0 0 100 ${hauteur}" preserveAspectRatio="none" style="height:${hauteur}px"><path d="${d}" fill="none" stroke="#f0c06244" stroke-width="3.4" vector-effect="non-scaling-stroke" style="stroke-width:14px"/><path d="${d}" fill="none" stroke="#f0c062" stroke-width="1" vector-effect="non-scaling-stroke" stroke-dasharray="2 9" stroke-linecap="round" style="stroke-width:5px"/></svg>`;
 const prochaine=prochaineEtape(p);
 for(const q of pts){
  const s=q.s,ouverte=c.unlocked(p,s.id),faite=!!p.campaign.clears[s.id];
  const classes=['etape',faite?'faite':ouverte?'ouverte':'fermee',s.boss?'boss':'',s.id===choisie?'choisie':''].join(' ');
  const etoiles=faite?el('span',{class:'etoiles',html:'★'.repeat(p.campaign.clears[s.id])+'<i>'+'★'.repeat(3-p.campaign.clears[s.id])+'</i>'}):null;
  const b=el('button',{type:'button',class:classes,'data-etape':s.id,'aria-label':`${chapitre}-${s.level} ${s.name}${faite?', terminé':ouverte?'':', verrouillé'}`,'aria-pressed':s.id===choisie?'true':'false',style:{left:q.x+'%',top:q.y+'px'},disabled:!ouverte||null,
   onclick:()=>{jouer('tap');choisie=s.id;dessiner();}},
   s.boss?el('img',{src:imageUnite(c.enemies(s.id)[0]),alt:''}):null,el('span',{},s.boss?'':`${chapitre}-${s.level}`),etoiles);
  piste.append(b);
  if(s.id===prochaine&&p.team.length)piste.append(el('img',{class:'chef',src:IMAGES_HEROS(p.team[0]),alt:'',style:{left:q.x+'%',top:(q.y-(s.boss?30:22))+'px'}}));
 }
 chemin.append(piste);
 const etoilesTotal=Object.values(p.campaign.clears).reduce((a,b)=>a+b,0);
 $('#ecran-campagne').replaceChildren(
  el('div',{class:'bandeau-chapitre',style:{backgroundImage:`url(${BANDEAUX[chapitre-1]})`}}),
  el('div',{class:'entete'},
   el('button',{type:'button',class:'btn-rond','aria-label':'Retour au village',html:icone('retour'),onclick:()=>{jouer('tap');allerA('village');}}),
   el('div',{class:'ressources'},el('span',{class:'ressource',html:icone('etoile')+`<span>${etoilesTotal} / 90</span>`}))),
  el('div',{class:'titre-chapitre'},el('small',{class:'contour'},'Chapitre '+chapitre),el('strong',{class:'titre-or'},ch.name)),
  el('div',{class:'onglets-chapitres'},...[1,2,3].map(n=>el('button',{type:'button','aria-pressed':n===chapitre?'true':'false',disabled:!regles.campagne.unlocked(p,(n-1)*10+1)||null,onclick:()=>{jouer('tap');chapitre=n;choisie=regles.campagne.stages.find(s=>s.chapter===n&&regles.campagne.unlocked(p,s.id)&&!p.campaign.clears[s.id])?.id||(n-1)*10+1;dessiner();}},'Chapitre '+n))),
  chemin,
  fiche()
 );
 const cible=chemin.querySelector('.choisie')||chemin.querySelector('.ouverte');
 if(cible)requestAnimationFrame(()=>{chemin.scrollTop=Math.max(0,parseFloat(cible.style.top)-chemin.clientHeight*.32);});
}

function fiche(){
 const p=etat.profil,c=regles.campagne,s=c.get(choisie);
 if(!s||!c.unlocked(p,s.id))return null;
 const premiere=!p.campaign.clears[s.id],ennemis=c.enemies(s.id);
 const nous=puissanceEquipe(p),eux=puissanceAdverse(s.id);
 const gains=[
  el('span',{class:'gain',html:icone('piece')+'+'+nombre(s.repeat.coins+(premiere?s.first.coins:0))}),
  premiere&&s.first.gems?el('span',{class:'gain',html:icone('cristal')+'+'+s.first.gems+' <small>1re victoire</small>'}):null,
  el('span',{class:'gain',html:icone('epee')+'Équipement'})
 ];
 const sansEquipe=!p.team.length;
 return el('div',{class:'feuille panneau fiche-etape'},
  el('h3',{class:'titre-or'},s.name),
  el('p',{class:'meta'},`Chapitre ${s.chapter} · Niveau ${s.level}${s.boss?' · Boss':''} · ${premiere?'Première victoire à obtenir':'Déjà terminé'}`),
  el('div',{class:'adversaires'},...ennemis.map((h,i)=>el('img',{src:imageUnite(h),alt:h.name,class:s.boss&&i===0?'boss':null,title:h.name}))),
  el('div',{class:'gains'},...gains),
  el('div',{class:'puissance',html:`${icone('heros')} Ton équipe <b>${nombre(nous)}</b> &nbsp;·&nbsp; Adversaires <b style="color:${eux>nous*1.15?'#ff8a7a':eux>nous*.85?'#ffd85e':'#9cf58a'}">${nombre(eux)}</b>`}),
  el('div',{class:'ligne-actions'},
   el('button',{type:'button',class:'btn btn-laque',onclick:()=>{jouer('tap');allerA('heros',{onglet:'equipe'});}},'Équipe'),
   el('button',{type:'button',class:'btn btn-or',disabled:sansEquipe||null,onclick:()=>{jouer('ouvrir');allerA('combat',{etape:s.id});}},sansEquipe?'Forme ton équipe':'Combattre'))
 );
}
