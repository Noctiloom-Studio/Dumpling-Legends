// Coffre d'expédition (butin hors ligne) : se remplit pendant l'absence du joueur, 12 heures au plus,
// d'autant plus vite que la campagne avance. Les règles sont dans progression-engine.js (createIdle).
import {el,etat,regles,enregistrer,ecouter,toast,nombre,$} from './noyau.js';
import {jouer} from './audio.js';
import {icone} from './icones.js';
import {ouvrirFeuille,fermerFeuille} from './ui.js';
import {volerVers} from './hud.js';

const duree=h=>{const m=Math.floor(h*60);return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):'');};

// Lance le coffre à la première visite (le champ n'existe pas dans les anciennes sauvegardes).
export function lancerCoffre(){
 if(etat.profil.idle)return;
 const r=regles.coffre.start(etat.profil,Date.now());
 if(r.ok)enregistrer(r.next);
}

// Bouton du village : coffre, jauge de remplissage et durée écoulée.
export function boutonCoffre(){
 lancerCoffre();
 const remplissage=el('i'),texte=el('small');
 const b=el('button',{type:'button',class:'coffre-garde','data-action':'coffre','aria-label':'Coffre d’expédition',onclick:()=>{jouer('ouvrir');ouvrirCoffre(b);}},
  el('span',{class:'ico-coffre',html:icone('coffre')}),
  el('span',{class:'jauge-coffre'},remplissage),texte);
 const maj=()=>{
  if(!b.isConnected&&b.dataset.pret)return arreter();
  b.dataset.pret='1';
  const g=regles.coffre.pending(etat.profil);
  remplissage.style.width=(g.hours/g.capHours*100).toFixed(1)+'%';
  texte.textContent=g.full?'Plein !':duree(g.hours);
  b.classList.toggle('plein',g.full);
  const pret=g.hours>=1,p=b.querySelector(':scope>.pastille');
  if(pret&&!p)b.append(el('i',{class:'pastille','aria-hidden':'true'}));else if(!pret&&p)p.remove();
 };
 const minuterie=setInterval(maj,20000),desab=ecouter('profil',maj);
 function arreter(){clearInterval(minuterie);desab();}
 maj();
 return b;
}

export function ouvrirCoffre(source){
 const gains=el('div',{class:'gains-coffre'}),jauge=el('span',{class:'jauge-p'}),rythme=el('p',{class:'note'});
 const bouton=el('button',{type:'button',class:'btn btn-or large',onclick:()=>recuperer(source)},'Récupérer');
 const dessiner=()=>{
  const g=regles.coffre.pending(etat.profil);
  jauge.replaceChildren(el('i',{style:{width:Math.min(100,g.hours/g.capHours*100)+'%'}}),el('b',{},g.full?'Coffre plein : 12 h':duree(g.hours)+' / 12 h'));
  gains.replaceChildren(
   el('span',{class:'gain',html:icone('piece')+nombre(g.coins)}),
   el('span',{class:'gain',html:icone('cristal')+nombre(g.gems)}));
  rythme.textContent=`Rythme actuel : ${nombre(g.rate.coins)} pièces et ${g.rate.gems} cristal${g.rate.gems>1?'s':''} par heure. Chaque niveau de campagne terminé l’accélère.`;
  bouton.disabled=g.coins<1&&g.gems<1;
 };
 dessiner();
 const minuterie=setInterval(dessiner,1000);
 ouvrirFeuille(el('div',{class:'coffre-feuille'},
  el('div',{class:'coffre-scene',html:icone('coffre','ico grand')}),
  el('p',{},'Pendant ton absence, ton équipe explore le royaume et remplit ce coffre, jusqu’à 12 heures de butin.'),
  jauge,gains,bouton,rythme),{titre:'Coffre d’expédition',classe:'coffre',fermer:()=>clearInterval(minuterie)});
}

function recuperer(source){
 const r=regles.coffre.collect(etat.profil,Date.now());
 if(!r.ok){if(r.next)enregistrer(r.next);toast(r.error);return;}
 enregistrer(r.next);jouer('niveau');fermerFeuille();
 const s=source&&source.isConnected?source:$('[data-action=coffre]');
 if(r.coins)volerVers(s,'piece',Math.min(10,3+Math.floor(r.coins/400)));
 if(r.gems)setTimeout(()=>volerVers(s,'cristal',Math.min(8,2+r.gems)),180);
 toast(`Butin récupéré : ${nombre(r.coins)} pièces${r.gems?' et '+r.gems+' cristal'+(r.gems>1?'s':''):''}.`);
}
