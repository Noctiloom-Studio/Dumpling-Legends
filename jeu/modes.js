// Modes de combat : Aventure, Donjons, Raids, présentés comme de grandes affiches illustrées.
import {declarerScene,allerA,$,el,etat,regles,IMAGES_HEROS} from './noyau.js';
import {jouer,jouerMusique} from './audio.js';
import {icone} from './icones.js';
import {navBas} from './hud.js';
import {prochaineEtape} from './campagne.js';

const BANDEAUX=['assets/ui/adventure-lanterns-illustration.webp','assets/ui/adventure-mist-illustration.webp','assets/ui/adventure-celestial-illustration.webp'];

declarerScene('modes',{
 async entrer(){
  jouerMusique('village');
  const p=etat.profil,c=regles.campagne,s=c.get(prochaineEtape(p));
  const donjonsFaits=Object.values(p.dungeons.clears).reduce((t,x)=>t+Object.keys(x).length,0);
  const raidsFaits=Object.values(p.raids.clears).reduce((t,x)=>t+Object.keys(x).length,0);
  const etoiles=Object.values(p.campaign.clears).reduce((a,b)=>a+b,0);
  const affiche=(id,fond,titre,sous,etat2,perso,action)=>el('button',{type:'button',class:'mode','data-mode':id,style:{backgroundImage:`url(${fond})`},onclick:()=>{jouer('ouvrir');action();}},
   el('span',{class:'txt'},el('strong',{class:'titre-or'},titre),el('small',{},sous),el('span',{class:'etat-mode'},etat2)),el('img',{class:'perso',src:perso,alt:''}));
  const e=$('#ecran-modes');e.hidden=false;
  e.replaceChildren(
   el('button',{type:'button',class:'btn-rond',style:{position:'absolute',top:'calc(10px + var(--haut))',left:'10px'},'aria-label':'Retour au village',html:icone('retour'),onclick:()=>{jouer('tap');allerA('village');}}),
   el('h2',{class:'titre-ecran titre-or'},'Combats'),
   el('div',{class:'zone'},el('div',{class:'defile'},
    affiche('campagne',BANDEAUX[(s?.chapter||1)-1],'Aventure',s?`Chapitre ${s.chapter} · ${s.chapter}-${s.level} ${s.name}`:'Royaume libéré',`${etoiles} / 90 étoiles`,IMAGES_HEROS(p.team[0]||'bao'),()=>allerA('campagne')),
    affiche('donjons','assets/ui/adventure-forge-illustration.webp','Donjons','Armes, armures, accessoires et trésors',`${donjonsFaits} / 20 difficultés`,'assets/enemies/boss20.webp',()=>allerA('donjons')),
    affiche('raids','assets/ui/adventure-moon-illustration.webp','Raids','Trois colosses à mécaniques uniques',`${raidsFaits} / 9 difficultés`,'assets/raids/moon-dragon.webp',()=>allerA('raids'))
   )),
   navBas('aventure')
  );
  e.querySelectorAll('.mode').forEach((m,i)=>m.animate([{opacity:0,translate:'40px 0'},{opacity:1,translate:'0 0'}],{duration:380,delay:i*90,easing:'cubic-bezier(.2,.9,.3,1.2)',fill:'backwards'}));
 },
 async sortir(){const e=$('#ecran-modes');e.hidden=true;e.replaceChildren();}
});
