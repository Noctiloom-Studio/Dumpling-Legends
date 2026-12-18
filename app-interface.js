'use strict';
// Interface vivante — présentation uniquement. Fondu entre les écrans, pastilles « quelque chose t'attend »,
// lanternes du village et gains affichés en pictogrammes. Aucune donnée n'est écrite : le module lit
// le profil déjà chargé par app-main.js. Les animations s'effacent avec « Réduire les animations ».
(()=>{
 if(typeof document==='undefined')return;
 const jeu=document.getElementById('game');
 if(!jeu)return;
 const html=document.documentElement;
 const calme=()=>html.classList.contains('reduced-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches;

 // Fondu à l'ouverture d'un écran ou d'une vue. Opacité seule : aucune dimension ni position ne change.
 const vues='.screen,.gacha-view,#battle-setup,#battle-live,#battle-result';
 new MutationObserver(changes=>{
  if(calme())return;
  for(const c of changes){
   const el=c.target;
   if(el.hidden||c.oldValue===null||!el.matches(vues))continue;
   el.animate([{opacity:0},{opacity:1}],{duration:200,easing:'ease-out'});
  }
 }).observe(jeu,{subtree:true,attributes:true,attributeFilter:['hidden'],attributeOldValue:true});

 // Pastilles : cadeau quotidien, mission à récupérer, invocation ×10 possible.
 function aRecuperer(){
  if(typeof profile==='undefined'||!profile)return {missions:false,invocation:false};
  let jour=null;
  try{jour=typeof localMissionDay==='function'?localMissionDay():day();}catch{jour=null;}
  const cadeau=jour!==null&&!(profile.daily>=jour);
  let mission=false;
  try{mission=missions.definitions.some(d=>missions.progress(profile,d,jour)>=d.target&&!missions.claimed(profile,d,jour));}catch{mission=false;}
  let dix=false;
  try{dix=profile.gems>=engine.cost*10;}catch{dix=false;}
  return {missions:cadeau||mission,invocation:cadeau||dix};
 }
 function pastille(bouton,active){
  if(!bouton)return;
  const p=bouton.querySelector(':scope>.dl-pastille');
  if(active&&!p){const i=document.createElement('i');i.className='dl-pastille';i.setAttribute('aria-hidden','true');bouton.append(i);}
  else if(!active&&p)p.remove();
 }
 function majPastilles(){
  const etat=aRecuperer();
  pastille(jeu.querySelector('#village-screen .shortcuts [data-dialog="quests"]'),etat.missions);
  pastille(document.querySelector('#global-nav [data-dialog="summon"]'),etat.invocation);
 }
 jeu.addEventListener('click',()=>setTimeout(majPastilles,0));
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)majPastilles();});
 majPastilles();

 // Lanternes qui s'élèvent derrière le décor du village (sous les commandes, sans capter les clics).
 const monde=jeu.querySelector('#village-screen .village-world');
 if(monde&&!monde.querySelector('.dl-lanternes')){
  const ciel=document.createElement('div');ciel.className='dl-lanternes';ciel.setAttribute('aria-hidden','true');
  for(const [x,d,r] of [[7,21,-3],[18,17,-11],[31,23,-6],[49,19,-15],[63,22,-1],[78,18,-9],[91,25,-13]]){
   const l=document.createElement('span');l.className='dl-lanterne';
   l.style.setProperty('--x',x+'%');l.style.setProperty('--d',d+'s');l.style.setProperty('--r',r+'s');
   ciel.append(l);
  }
  monde.append(ciel);
 }

 // Gains en pictogrammes : le texte d'origine reste en place pour les lecteurs d'écran.
 const ICONES={
  pieces:'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" shape-rendering="crispEdges"><path fill="#a76b31" d="M7 2h10l5 5v10l-5 5H7l-5-5V7z"/><path fill="#f4cd70" d="M7 4h10l3 3v10l-3 3H7l-3-3V7z"/><path fill="#a76b31" d="M10 7h4v10h-4z"/></svg>',
  cristaux:'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" shape-rendering="crispEdges"><path fill="#75c7e9" d="M7 2h10l6 8-11 12L1 10z"/><path fill="#d4f5ff" d="m7 2 5 8H1zm10 0 6 8H12z"/><path fill="#4d81bd" d="m12 10 11 0-11 12z"/></svg>',
  objet:'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" shape-rendering="crispEdges"><path fill="#5b3a26" d="M4 18h3v3H4z"/><path fill="#d7ad70" d="M3 15h8v3H3zM6 12h2v3H6z"/><path fill="#e8eef7" d="M8 10 18 2h4v4L14 16l-3-3z"/><path fill="#9fb2c9" d="m11 13 9-9 1 1-9 9z"/></svg>'
 };
 const chiffre=s=>Number(String(s).replace(/[^\d]/g,''));
 function lireGains(texte){
  const gains=[];
  const pieces=texte.match(/(\d[\d\s\u00a0\u202f]*)\s*pièces/);
  if(pieces)gains.push(['pieces','+'+chiffre(pieces[1]).toLocaleString('fr-FR'),'']);
  const cristaux=texte.match(/(\d[\d\s\u00a0\u202f]*)\s*cristaux/);
  if(cristaux)gains.push(['cristaux','+'+chiffre(cristaux[1]).toLocaleString('fr-FR'),/première victoire/.test(texte)?'1re victoire':'']);
  if(/équipement garanti/i.test(texte))gains.push(['objet','Équipement','garanti']);
  else{
   const objet=texte.split('·').slice(1).map(s=>s.trim()).find(s=>s&&!/pièces|cristaux/.test(s));
   if(objet)gains.push(['objet',objet.replace(/\..*$/,'').trim(),'']);
  }
  return gains;
 }
 function afficherGains(source){
  const gains=lireGains(source.textContent||'');
  let liste=source.nextElementSibling;
  if(!liste||!liste.classList.contains('dl-gains')){
   liste=document.createElement('ul');liste.className='dl-gains';liste.setAttribute('aria-hidden','true');source.after(liste);
  }
  if(!gains.length){source.classList.remove('dl-lecteur');liste.hidden=true;return;}
  liste.hidden=false;
  liste.replaceChildren(...gains.map(([type,valeur,note])=>{
   const li=document.createElement('li');li.className='dl-gain';li.dataset.gain=type;li.innerHTML=ICONES[type];
   li.append(document.createTextNode(valeur));
   if(note){const s=document.createElement('small');s.textContent=note;li.append(s);}
   return li;
  }));
  source.classList.add('dl-lecteur');
 }
 for(const id of ['campaign-stage-reward','dungeon-stage-reward','raid-reward','battle-stage-reward']){
  const source=document.getElementById(id);
  if(!source)continue;
  new MutationObserver(()=>afficherGains(source)).observe(source,{childList:true,characterData:true,subtree:true});
  if(source.textContent.trim())afficherGains(source);
 }
})();
