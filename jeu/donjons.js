// Donjons (quatre lieux, cinq difficultés) et raids (trois colosses, trois difficultés).
import {declarerScene,allerA,$,el,nombre,etat,regles,imageUnite,ecouter} from './noyau.js';
import {jouer,jouerMusique} from './audio.js';
import {icone} from './icones.js';
import {navBas,majBarreHaut} from './hud.js';
import {ficheCombat,gain,gainObjet,iconeElement} from './ui.js';

export const FONDS_DONJONS={forge:'assets/ui/adventure-forge-illustration.webp',jade:'assets/ui/adventure-jade-illustration.webp',moon:'assets/ui/adventure-moon-illustration.webp',treasure:'assets/ui/adventure-treasure-illustration.webp'};
export const FONDS_RAIDS={oni:'assets/ui/adventure-forge-illustration.webp',turtle:'assets/ui/adventure-jade-illustration.webp','moon-dragon':'assets/ui/adventure-moon-illustration.webp'};

function ecranLieux(type){
 const estRaid=type==='raids',sys=estRaid?regles.raids:regles.donjons,max=estRaid?3:5,ecranId='#ecran-'+type;
 let choix=null,niveau=1,desabonner=[];
 function premierNiveauOuvert(id){const p=etat.profil,clears=(estRaid?p.raids:p.dungeons).clears[id];for(let n=1;n<=max;n++)if(sys.unlocked(p,id,n)&&!clears[n])return n;return max;}
 function dessiner(){
  const p=etat.profil,clearsDe=id=>(estRaid?p.raids:p.dungeons).clears[id];
  const lieux=sys.definitions.map(d=>{
   const faits=Object.keys(clearsDe(d.id)).length,boss=sys.enemies(d.id,1)[0];
   return el('button',{type:'button',class:'lieu','data-lieu':d.id,'aria-pressed':choix===d.id?'true':'false',style:{backgroundImage:`url(${(estRaid?FONDS_RAIDS:FONDS_DONJONS)[d.id]})`},onclick:()=>{jouer('tap');choix=d.id;niveau=premierNiveauOuvert(d.id);dessiner();}},
    el('span',{class:'txt'},el('strong',{},d.name),el('small',{html:estRaid?iconeElement(d.element,'ico mini')+' '+d.description:'Récompenses : '+d.label})),
    el('span',{class:'progression'},...Array.from({length:max},(_,i)=>el('i',{class:clearsDe(d.id)[i+1]?'ok':''}))),
    el('img',{class:'perso',src:imageUnite(boss),alt:''}));
  });
  const e=$(ecranId);
  e.replaceChildren(
   el('button',{type:'button',class:'btn-rond',style:{position:'absolute',top:'calc(10px + var(--haut))',left:'10px'},'aria-label':'Retour aux combats',html:icone('retour'),onclick:()=>{jouer('tap');allerA('modes');}}),
   el('h2',{class:'titre-ecran titre-or'},estRaid?'Raids':'Donjons'),
   el('div',{class:'zone'},el('div',{class:'defile'},el('div',{class:'liste-lieux'},...lieux),el('div',{style:{height:choix?'380px':'0'}}))),
   choix?fiche():navBas('aventure')
  );
 }
 function fiche(){
  const p=etat.profil,d=sys.get(choix,niveau),r=sys.reward(p,choix,niveau),ennemis=sys.enemies(choix,niveau),item=r.itemId&&regles.equipement.get(r.itemId);
  const clears=(estRaid?p.raids:p.dungeons).clears[choix];
  const boite=ficheCombat({
   titre:d.name,
   meta:`${d.difficulty} · ${r.first?'Première victoire à obtenir':'Déjà terminé'}`,
   ennemis,boss:estRaid||d.boss,
   gains:[gain('piece','+'+nombre(r.coins)),r.gems?gain('cristal','+'+r.gems,'1re victoire'):null,item?gainObjet(item):estRaid?el('span',{class:'gain'},'Difficulté Mythique : '+regles.equipement.get(d.itemId).name):null],
   lancer:()=>allerA('combat',{mode:estRaid?'raid':'donjon',id:choix,niveau}),
   retour:()=>allerA('heros',{onglet:'equipe'})
  });
  const niveaux=el('div',{class:'niveaux'},...Array.from({length:max},(_,i)=>{const n=i+1,ouvert=sys.unlocked(p,choix,n);return el('button',{type:'button','aria-pressed':n===niveau?'true':'false',disabled:!ouvert||null,onclick:()=>{jouer('tap');niveau=n;dessiner();}},String(n),el('small',{},sys.difficulties[i]),el('span',{class:'e'},clears[n]?'★'.repeat(clears[n]):''));}));
  boite.querySelector('.meta').after(niveaux);
  if(estRaid)niveaux.after(el('p',{class:'mecanique'},el('b',{},'Mécanique · '),d.description,' Sous la moitié de ses PV, le colosse passe en phase 2 : attaque +25 %.'));
  boite.prepend(el('button',{type:'button',class:'fermer','aria-label':'Fermer',onclick:()=>{jouer('tap');choix=null;dessiner();}},'×'));
  return boite;
 }
 return {
  async entrer({id,niveau:n}={}){
   jouerMusique('village');
   choix=id||null;niveau=n||(id?premierNiveauOuvert(id):1);
   $(ecranId).hidden=false;dessiner();
   desabonner.push(ecouter('profil',majBarreHaut));
  },
  async sortir(){for(const d of desabonner)d();desabonner=[];const e=$(ecranId);e.hidden=true;e.replaceChildren();}
 };
}
declarerScene('donjons',ecranLieux('donjons'));
declarerScene('raids',ecranLieux('raids'));
