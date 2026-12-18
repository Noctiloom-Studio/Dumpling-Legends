// Missions : quotidiennes et succès, sur parchemin, avec récompenses qui s'envolent vers les compteurs.
import {declarerScene,$,el,nombre,toast,etat,regles,enregistrer,jourLocal,ecouter} from './noyau.js';
import {jouer,jouerMusique} from './audio.js';
import {icone} from './icones.js';
import {navBas,majBarreHaut,barreHaut,volerVers} from './hud.js';
import {onglets,jauge} from './ui.js';

let onglet='quotidiennes',desabonner=[];
export function missionsPretes(p=etat.profil){
 const m=regles.missions,jour=jourLocal();
 return m.definitions.filter(d=>!m.claimed(p,d,jour)&&m.progress(p,d,jour)>=d.target);
}

declarerScene('missions',{
 async entrer({onglet:o}={}){
  jouerMusique('village');
  const pretes=missionsPretes();
  onglet=o||(pretes.some(d=>d.daily)||!pretes.length?'quotidiennes':'succes');
  $('#ecran-missions').hidden=false;dessiner();
  desabonner.push(ecouter('profil',()=>{majBarreHaut();dessiner();}));
 },
 async sortir(){for(const d of desabonner)d();desabonner=[];const e=$('#ecran-missions');e.hidden=true;e.replaceChildren();}
});

function dessiner(){
 const p=etat.profil,m=regles.missions,jour=jourLocal(),pretes=missionsPretes(p);
 const liste=m.definitions.filter(d=>onglet==='quotidiennes'?d.daily:!d.daily).sort((a,b)=>{
  const etat2=d=>m.claimed(p,d,jour)?2:m.progress(p,d,jour)>=d.target?0:1;return etat2(a)-etat2(b);
 });
 const faites=m.definitions.filter(d=>d.daily&&m.claimed(p,d,jour)).length,totalJour=m.definitions.filter(d=>d.daily).length;
 $('#ecran-missions').replaceChildren(
  barreHaut(),
  el('div',{class:'zone',style:{top:'calc(70px + var(--haut))'}},
   el('h2',{class:'titre-or',style:{margin:'0',textAlign:'center',fontSize:'1.6rem'}},'Missions'),
   onglets([['quotidiennes','Quotidiennes',pretes.some(d=>d.daily)],['succes','Succès',pretes.some(d=>!d.daily)]],onglet,o=>{onglet=o;dessiner();}),
   onglet==='quotidiennes'?el('div',{class:'cadre',style:{padding:'2px 4px'}},el('p',{class:'note',style:{margin:'0 0 6px',textAlign:'center'}},'Missions du jour terminées'),jauge(faites,totalJour,faites===totalJour?'pleine':'')):null,
   el('div',{class:'defile'},...liste.map(d=>carte(d,p,jour)))),
  navBas('missions')
 );
}
function carte(d,p,jour){
 const m=regles.missions,v=m.progress(p,d,jour),prise=m.claimed(p,d,jour),prete=!prise&&v>=d.target;
 return el('article',{class:'mission parchemin'+(prise?' faite':'')+(prete?' prete':''),'data-mission':d.id},
  el('h4',{},d.name),
  el('p',{},d.description),
  jauge(v,d.target,v>=d.target?'pleine':''),
  el('div',{class:'recompenses',html:`<span>${icone('piece')}${nombre(d.coins)}</span><span>${icone('cristal')}${d.gems}</span>`}),
  el('div',{class:'action'},prise?el('span',{class:'tampon'},'Fait'):el('button',{type:'button',class:prete?'btn btn-or':'btn btn-laque',disabled:!prete||null,onclick:e=>recuperer(d,e.currentTarget)},prete?'Récupérer':'En cours'))
 );
}
function recuperer(d,bouton){
 const r=regles.missions.claim(etat.profil,d.id,jourLocal());
 if(!r.ok){toast(r.error,{type:'erreur'});return;}
 const source=bouton.getBoundingClientRect();
 const ancre=el('span',{style:{position:'fixed',left:source.left+'px',top:source.top+'px',width:source.width+'px',height:source.height+'px',pointerEvents:'none'}});document.body.append(ancre);
 enregistrer(r.next);jouer('niveau');
 volerVers(ancre,'piece',6);setTimeout(()=>volerVers(ancre,'cristal',5),150);setTimeout(()=>ancre.remove(),1500);
 toast(d.name+' : +'+nombre(d.coins)+' pièces, +'+d.gems+' cristaux');
}
