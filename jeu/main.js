// Démarrage : polices, rendu, chargement des illustrations, puis écran titre.
import {demarrerRendu,chargerImages,allerA,$,el} from './noyau.js';
import './titre.js';
import './village.js';
import './campagne.js';
import './combat.js';
import './invocation.js';
import './heros.js';
import './modes.js';
import './donjons.js';
import './sac.js';
import './missions.js';

const HEROS=['bao','miso','nori','suki','yuzu','mochi','sakura','raijin','kumo','haku','akari','tsuki'];
const ENNEMIS=['bandit','wisp','scout','shade','herbalist','boss10','boss20','boss30'];
const IMAGES=[
 'assets/ui/title-background.webp','assets/ui/title-logo.webp','assets/ui/village-hd.webp','assets/ui/summon-sanctuary-hd.webp',
 'assets/ui/adventure-lanterns-illustration.webp','assets/ui/adventure-mist-illustration.webp','assets/ui/adventure-celestial-illustration.webp',
 'assets/ui/adventure-forge-illustration.webp','assets/ui/adventure-jade-illustration.webp','assets/ui/adventure-moon-illustration.webp','assets/ui/adventure-treasure-illustration.webp',
 'assets/raids/oni.webp','assets/raids/turtle.webp','assets/raids/moon-dragon.webp',
 ...HEROS.map(h=>'assets/heroes/'+h+'.webp'),...ENNEMIS.map(e=>'assets/enemies/'+e+'.webp')
];

async function demarrer(){
 const jauge=$('#ecran-chargement .jauge i'),texte=$('#ecran-chargement p');
 try{
  await Promise.all([document.fonts.load('40px "Lilita One"'),document.fonts.load('800 16px "Nunito"')]).catch(()=>{});
  if(!window.PIXI)throw Error('PixiJS indisponible');
  await demarrerRendu();
  await chargerImages(IMAGES,p=>{jauge.style.width=Math.round(p*100)+'%';});
  texte.textContent='Les lanternes s’allument…';
  await allerA('titre',{},{transition:false});
  const chargement=$('#ecran-chargement');
  await chargement.animate([{opacity:1},{opacity:0}],{duration:450,fill:'forwards'}).finished;
  chargement.hidden=true;
 }catch(err){
  console.error(err);
  texte.replaceChildren('Ce navigateur ne peut pas afficher le nouveau village. ',el('a',{href:'classique.html'},'Ouvrir l’interface classique'));
 }
}
demarrer();
