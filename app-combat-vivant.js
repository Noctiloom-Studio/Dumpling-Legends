'use strict';
// Combat vivant — couche de présentation uniquement : aucune règle de combat, aucune donnée sauvegardée.
// Les héros respirent, s'élancent, encaissent et s'écrasent au K.-O. ; chaque élément a ses particules ;
// les compétences ont leur bandeau ; les bruitages sont synthétisés (Web Audio, aucun fichier).
// Animations par l'API Web Animations sur les propriétés translate/scale, indépendantes des styles existants.
// Tout mouvement s'efface avec « Réduire les animations » ou la préférence système ; le son se règle à part.
(()=>{
 if(typeof document==='undefined'||typeof renderBattleImpact!=='function'||typeof finishBattle!=='function')return;
 const html=document.documentElement;
 const calme=()=>html.classList.contains('reduced-motion')||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const vitesse=()=>[1,2,4].includes(battleSpeed)?battleSpeed:1;
 const cadence=()=>480/vitesse(); // intervalle entre deux tours, identique au moteur d'affichage
 const PALETTES={
  fire:['#fff0a0','#ffa040','#e8432c'],water:['#d6f6ff','#58b4f2','#2c62c9'],nature:['#e4ffa6','#78d05e','#2f8f4a'],
  lightning:['#fffbd0','#ffe14a','#b98cff'],ice:['#ffffff','#bdf0ff','#6fc3ec'],wind:['#f0fff8','#9ef0c8','#47b98e'],
  earth:['#ffe7b8','#d39a5a','#7d5232'],moon:['#fffaf0','#ddd0ff','#9a7fe0'],shadow:['#e6d2ff','#9a66e0','#4a2a7a'],
  neutral:['#ffffff','#ffe1a0','#c9a46e'],heal:['#ffffff','#a8f5b4','#46c06a'],shield:['#ffffff','#bfe4ff','#5aa2e6'],smoke:['#ffffff','#e9e1f2','#b7a9c8']
 };
 const CORPS_A_CORPS=new Set(['Gardien','Combattant','Assassin']);
 const minuteurs=new Set();
 function plusTard(fn,ms){const id=setTimeout(()=>{minuteurs.delete(id);try{fn();}catch{}},Math.max(0,ms));minuteurs.add(id);}

 /* ---------------- Son ---------------- */
 const son={ctx:null,sortie:null,actif:true};
 const caseSon=document.getElementById('setting-sound');
 if(caseSon){son.actif=caseSon.checked;caseSon.addEventListener('change',()=>{son.actif=caseSon.checked;});}
 function audio(){
  if(!son.actif)return null;
  try{
   if(!son.ctx){
    const Contexte=window.AudioContext||window.webkitAudioContext;
    if(!Contexte)return null;
    son.ctx=new Contexte();son.sortie=son.ctx.createGain();son.sortie.gain.value=.3;son.sortie.connect(son.ctx.destination);
   }
   if(son.ctx.state==='suspended')son.ctx.resume();
   return son.ctx;
  }catch{return null;}
 }
 function ton(freq,{t=0,duree=.15,type='sine',vol=.5,vers=null,attaque=.005}={}){
  const c=audio();if(!c)return;
  const o=c.createOscillator(),g=c.createGain(),d=c.currentTime+t;
  o.type=type;o.frequency.setValueAtTime(freq,d);if(vers)o.frequency.exponentialRampToValueAtTime(vers,d+duree);
  g.gain.setValueAtTime(.0001,d);g.gain.exponentialRampToValueAtTime(vol,d+attaque);g.gain.exponentialRampToValueAtTime(.0001,d+duree);
  o.connect(g).connect(son.sortie);o.start(d);o.stop(d+duree+.03);
 }
 function souffle({t=0,duree=.12,vol=.4,frequence=1800,q=.8,filtre='bandpass',vers=null}={}){
  const c=audio();if(!c)return;
  const d=c.currentTime+t,n=Math.max(1,Math.floor(c.sampleRate*duree)),tampon=c.createBuffer(1,n,c.sampleRate),data=tampon.getChannelData(0);
  for(let i=0;i<n;i++)data[i]=Math.random()*2-1;
  const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
  s.buffer=tampon;f.type=filtre;f.frequency.setValueAtTime(frequence,d);if(vers)f.frequency.exponentialRampToValueAtTime(vers,d+duree);f.Q.value=q;
  g.gain.setValueAtTime(vol,d);g.gain.exponentialRampToValueAtTime(.0001,d+duree);
  s.connect(f).connect(g).connect(son.sortie);s.start(d);s.stop(d+duree+.03);
 }
 const BRUITS={
  coup(){souffle({duree:.09,vol:.42,frequence:1400});ton(150,{duree:.12,vers:55,vol:.55});},
  lourd(){souffle({duree:.24,vol:.5,frequence:520,filtre:'lowpass',vers:110});ton(92,{duree:.32,vers:38,vol:.7});},
  competence(){ton(260,{duree:.26,vers:880,type:'sawtooth',vol:.14});ton(1320,{t:.17,duree:.34,type:'triangle',vol:.2});souffle({t:.18,duree:.2,vol:.3,frequence:900,vers:3200});},
  soin(){ton(784,{duree:.18,type:'triangle',vol:.2});ton(1175,{t:.08,duree:.24,type:'triangle',vol:.18});ton(1568,{t:.16,duree:.3,vol:.12});},
  bouclier(){ton(660,{duree:.26,type:'triangle',vol:.2});ton(990,{duree:.3,vol:.13});ton(1320,{t:.04,duree:.2,vol:.07});},
  ko(){souffle({duree:.32,vol:.32,frequence:1300,filtre:'lowpass',vers:180});ton(420,{duree:.28,vers:110,type:'square',vol:.07});},
  entree(){ton(110,{duree:1.1,vol:.45,attaque:.01});ton(220,{duree:.8,type:'triangle',vol:.14});ton(330,{t:.02,duree:.6,vol:.07});},
  etoile(i=0){ton(1047*Math.pow(1.26,i),{duree:.22,type:'triangle',vol:.16});},
  victoire(){[523,659,784,1047].forEach((f,i)=>ton(f,{t:i*.11,duree:i===3?.6:.18,type:'triangle',vol:.22}));ton(1568,{t:.44,duree:.5,vol:.09});},
  defaite(){[392,330,262].forEach((f,i)=>ton(f,{t:i*.2,duree:.32,type:'triangle',vol:.18}));}
 };
 function jouer(nom,...args){if(!son.actif)return;try{BRUITS[nom]?.(...args);}catch{}}

 /* ---------------- Particules ---------------- */
 const P={arene:null,toile:null,ctx:null,liste:[],raf:0,ratio:1,avant:0};
 function arene(){return document.querySelector('#battle-live .battle-arena');}
 function preparerToile(){
  const a=arene();if(!a)return false;
  if(P.arene!==a||!P.toile?.isConnected){
   P.toile=document.createElement('canvas');P.toile.className='dl-particules';P.toile.setAttribute('aria-hidden','true');
   a.append(P.toile);P.ctx=P.toile.getContext('2d');P.arene=a;
  }
  const r=Math.min(2,window.devicePixelRatio||1),w=a.clientWidth,h=a.scrollHeight;
  if(P.toile.width!==Math.round(w*r)||P.toile.height!==Math.round(h*r)){P.toile.width=Math.round(w*r);P.toile.height=Math.round(h*r);P.toile.style.height=h+'px';}
  P.ratio=r;return true;
 }
 function centre(el,hauteur=.55){
  const a=P.arene.getBoundingClientRect(),r=el.getBoundingClientRect();
  return {x:r.left-a.left+r.width/2,y:r.top-a.top+P.arene.scrollTop+r.height*hauteur,w:r.width};
 }
 function demarrer(){if(!P.raf){P.avant=performance.now();P.raf=requestAnimationFrame(boucle);}}
 function boucle(maintenant){
  const dt=Math.min(.05,(maintenant-P.avant)/1000)*Math.min(2,vitesse());P.avant=maintenant;
  const ctx=P.ctx;if(!ctx||!P.toile.isConnected){P.liste=[];P.raf=0;return;}
  ctx.setTransform(P.ratio,0,0,P.ratio,0,0);ctx.clearRect(0,0,P.toile.width,P.toile.height);
  const suite=[];
  for(const p of P.liste){
   p.vie-=dt;
   if(p.type==='projectile'){
    p.t+=dt;const k=Math.min(1,p.t/p.duree);
    const x=p.x0+(p.x1-p.x0)*k,y=p.y0+(p.y1-p.y0)*k-Math.sin(Math.PI*k)*p.arc;
    if(Math.random()<.8)suite.push({type:'grain',x,y,vx:(Math.random()-.5)*30,vy:(Math.random()-.5)*30,g:0,taille:3,vie:.22,max:.22,c:p.c[1+Math.floor(Math.random()*2)]});
    ctx.globalAlpha=1;ctx.fillStyle=p.c[1];ctx.fillRect(Math.round(x-5),Math.round(y-5),10,10);ctx.fillStyle=p.c[0];ctx.fillRect(Math.round(x-3),Math.round(y-3),6,6);
    if(k<1)suite.push(p);continue;
   }
   if(p.vie<=0)continue;
   const a=Math.max(0,p.vie/p.max);ctx.globalAlpha=a;
   if(p.type==='anneau'){
    const k=1-a,r=p.r0+(p.r1-p.r0)*(1-Math.pow(1-k,3));
    ctx.strokeStyle=p.c;ctx.lineWidth=Math.max(1,4*a);ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*.45,0,0,Math.PI*2);ctx.stroke();
   }else{
    p.vx*=.985;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
    const s=Math.max(1,Math.round(p.taille*(.5+a*.5)));ctx.fillStyle=p.c;
    if(p.type==='croix'){ctx.fillRect(Math.round(p.x-s),Math.round(p.y),s*2+1,1+s/2|0);ctx.fillRect(Math.round(p.x),Math.round(p.y-s),1+s/2|0,s*2+1);}
    else ctx.fillRect(Math.round(p.x-s/2),Math.round(p.y-s/2),s,s);
   }
   suite.push(p);
  }
  ctx.globalAlpha=1;P.liste=suite;
  P.raf=P.liste.length?requestAnimationFrame(boucle):0;
  if(!P.raf)ctx.clearRect(0,0,P.toile.width,P.toile.height);
 }
 function jaillir(el,palette,{n=16,force=1,type='grain',monte=false,hauteur=.55}={}){
  if(!el||!preparerToile())return;
  const o=centre(el,hauteur),pal=PALETTES[palette]||PALETTES.neutral;
  for(let i=0;i<n;i++){
   const angle=monte?-Math.PI/2+(Math.random()-.5)*1.4:Math.random()*Math.PI*2,v=(monte?60:110+Math.random()*170)*force*(.5+Math.random());
   P.liste.push({type,x:o.x+(Math.random()-.5)*o.w*.3,y:o.y+(Math.random()-.5)*12,vx:Math.cos(angle)*v*(monte?.4:1),vy:Math.sin(angle)*v,g:monte?-40:420,
    taille:type==='croix'?3:3+Math.random()*4*force,vie:.45+Math.random()*.4,max:.85,c:pal[Math.floor(Math.random()*pal.length)]});
  }
  demarrer();
 }
 function anneau(el,palette,grand=1){
  if(!el||!preparerToile())return;
  const o=centre(el,.82),pal=PALETTES[palette]||PALETTES.neutral;
  P.liste.push({type:'anneau',x:o.x,y:o.y,r0:6,r1:o.w*.62*grand,vie:.5,max:.5,c:pal[1]});
  P.liste.push({type:'anneau',x:o.x,y:o.y,r0:2,r1:o.w*.4*grand,vie:.38,max:.38,c:pal[0]});
  demarrer();
 }
 function projectile(de,vers,palette,duree){
  if(!de||!vers||!preparerToile())return;
  const a=centre(de,.45),b=centre(vers,.5);
  P.liste.push({type:'projectile',x0:a.x,y0:a.y,x1:b.x,y1:b.y,t:0,duree:duree/1000,arc:Math.min(40,Math.abs(b.x-a.x)*.12+8),vie:9,max:9,c:PALETTES[palette]||PALETTES.neutral});
  demarrer();
 }
 function fumee(el){
  if(!el||!preparerToile())return;
  const o=centre(el,.8),pal=PALETTES.smoke;
  for(let i=0;i<14;i++)P.liste.push({type:'grain',x:o.x+(Math.random()-.5)*o.w*.6,y:o.y,vx:(Math.random()-.5)*70,vy:-20-Math.random()*50,g:-10,taille:6+Math.random()*6,vie:.5+Math.random()*.4,max:.9,c:pal[i%3]});
  demarrer();
 }

 /* ---------------- Gestes ---------------- */
 const portrait=carte=>carte?.querySelector('.battle-portrait');
 function vecteur(a,b){const r1=a.getBoundingClientRect(),r2=b.getBoundingClientRect();return [r2.left+r2.width/2-(r1.left+r1.width/2),r2.top+r2.height/2-(r1.top+r1.height/2)];}
 function eclair(svg,filtre,duree,delai=0){svg?.animate([{filter:filtre},{filter:'none'}],{duration:duree,delay:delai,easing:'ease-out'});}
 function secouer(a,fort){if(!a)return;const d=fort?5:3;a.animate([{translate:'0 0'},{translate:`${-d}px ${d/2}px`},{translate:`${d}px ${-d/2}px`},{translate:`${-d*.6}px 1px`},{translate:`${d*.4}px 0`},{translate:'0 0'}],{duration:fort?300:200,easing:'linear'});}

 // Geste de l'attaquant ; renvoie le délai (ms) avant que le coup ne porte.
 function elan(carteA,carteC,acteur,kind,palette,delai){
  const p=portrait(carteA);if(!p)return 0;
  const D=Math.min(440,Math.max(150,cadence()*.85));
  if(kind==='heal'||kind==='shield'||!carteC||carteA===carteC){
   p.animate([{translate:'0 0',scale:'1 1'},{translate:'0 -10px',scale:'.96 1.05',offset:.35},{translate:'0 0',scale:'1 1'}],{duration:D,delay:delai,easing:'ease-out'});
   eclair(p.querySelector('svg'),'brightness(1.6) drop-shadow(0 0 8px #fff8)',D*.7,delai);
   return D*.32;
  }
  const [dx,dy]=vecteur(carteA,carteC),distance=Math.hypot(dx,dy)||1;
  if(CORPS_A_CORPS.has(acteur.hero.role)||!acteur.hero.role){
   const k=Math.min(.42,90/distance),x=dx*k,y=dy*k;
   p.animate([
    {translate:'0 0',scale:'1 1'},
    {translate:`${-x*.18}px ${-y*.18}px`,scale:'.93 1.07',offset:.25},
    {translate:`${x}px ${y}px`,scale:'1.12 .9',offset:.45},
    {translate:`${x*.9}px ${y*.9}px`,scale:'1 1',offset:.62},
    {translate:'0 0',scale:'1 1'}
   ],{duration:D,delay:delai,easing:'cubic-bezier(.3,.7,.4,1)'});
   return D*.45;
  }
  p.animate([{translate:'0 0',scale:'1 1'},{translate:'0 -7px',scale:'.94 1.07',offset:.25},{translate:'0 0',scale:'1.05 .95',offset:.45},{translate:'0 0',scale:'1 1'}],{duration:D,delay:delai,easing:'ease-out'});
  const vol=Math.max(90,D*.34);
  plusTard(()=>projectile(p,portrait(carteC),palette,vol),delai+D*.22);
  return D*.22+vol;
 }
 // Réaction de la cible au moment où le coup porte.
 function encaisser(carteC,carteA,last,palette){
  const p=portrait(carteC);if(!p)return;
  const lourd=last.kind==='skill';
  if(last.kind==='hit'||last.kind==='skill'){
   const [dx,dy]=carteA&&carteA!==carteC?vecteur(carteA,carteC):[1,0],n=Math.hypot(dx,dy)||1;
   const rx=dx/n*(lourd?12:7),ry=dy/n*(lourd?7:4);
   p.animate([{translate:'0 0',scale:'1 1'},{translate:`${rx}px ${ry}px`,scale:'1.15 .84',offset:.25},{translate:`${-rx*.25}px 0`,scale:'.96 1.05',offset:.6},{translate:'0 0',scale:'1 1'}],{duration:Math.max(190,cadence()*.6),easing:'ease-out'});
   eclair(p.querySelector('svg'),'brightness(2.6) saturate(.35)',150);
   jaillir(p,palette,{n:lourd?30:15,force:lourd?1.45:1});
   if(lourd){anneau(p,palette,1.2);secouer(P.arene,true);}
   else if(last.amount>0)secouer(P.arene,false);
   jouer(lourd?'lourd':'coup');
  }else if(last.kind==='heal'){
   jaillir(p,'heal',{n:14,type:'croix',monte:true,hauteur:.75});
   eclair(p.querySelector('svg'),'brightness(1.5) drop-shadow(0 0 10px #8ff0a4)',360);
   jouer('soin');
  }else if(last.kind==='shield'){
   anneau(p,'shield',1.3);
   eclair(p.querySelector('svg'),'drop-shadow(0 0 10px #9fd8ff) brightness(1.3)',420);
   jouer('bouclier');
  }
 }
 // Le chiffre jaillit au moment de l'impact, puis s'envole.
 function chiffre(carteC,impact){
  const effet=carteC?.querySelector('.battle-effect.is-visible');if(!effet)return;
  const fort=effet.dataset.kind==='skill';
  effet.animate([
   {opacity:0,translate:'0 6px',scale:.3},
   {opacity:1,translate:'0 -6px',scale:fort?1.45:1.25,offset:.16},
   {opacity:1,translate:'0 -12px',scale:1,offset:.42},
   {opacity:0,translate:'0 -30px',scale:.95}
  ],{duration:Math.max(560,cadence()*1.7),delay:impact,fill:'both',easing:'cubic-bezier(.2,.8,.3,1)'});
 }
 // Bandeau de compétence ; renvoie la durée pendant laquelle le tour suivant attend.
 function bandeau(acteur,palette){
  const a=arene();if(!a||typeof sprite!=='function')return 0;
  const C=Math.round(950/Math.min(2,vitesse()));
  const pal=PALETTES[palette]||PALETTES.neutral,ennemi=acteur.side==='enemy',sens=ennemi?-1:1;
  const el=document.createElement('div');el.className='dl-coupe'+(ennemi?' ennemi':'');el.setAttribute('aria-hidden','true');
  el.style.setProperty('--dl-c1',pal[2]+'e6');el.style.setProperty('--dl-c2',pal[1]+'cc');
  el.style.top=Math.round(a.scrollTop+a.clientHeight*.3)+'px';
  const art=sprite(acteur.hero),nom=document.createElement('strong'),sous=document.createElement('small');
  sous.textContent=ennemi?'Compétence adverse':'Compétence';nom.append(acteur.hero.name,sous);
  el.append(art,nom);a.append(el);
  el.animate([{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.82},{opacity:0}],{duration:C,fill:'forwards'});
  art.animate([{translate:`${-130*sens}% 0`},{translate:'0 0',offset:.22},{translate:`${6*sens}% 0`,offset:.8},{translate:`${150*sens}% 0`}],{duration:C,fill:'forwards',easing:'cubic-bezier(.2,.9,.3,1)'});
  nom.animate([{translate:`${50*sens}px 0`,opacity:0},{translate:'0 0',opacity:1,offset:.26},{translate:'0 0',opacity:1,offset:.8},{translate:`${-30*sens}px 0`,opacity:0}],{duration:C,fill:'forwards'});
  plusTard(()=>el.remove(),C+40);
  jouer('competence');
  return Math.round(C*.72);
 }

 /* ---------------- Déroulé d'un tour ---------------- */
 let pointsDeVie=new Map(),attente=0;
 function nettoyer(){
  for(const id of minuteurs)clearTimeout(id);minuteurs.clear();
  for(const el of document.querySelectorAll('#battle-live .dl-coupe'))el.remove();
  P.liste=[];attente=0;
 }
 function entree(){
  pointsDeVie=new Map(battle.units.map(u=>[u.key,u.hp]));
  if(calme())return;
  jouer('entree');
  attente=performance.now()+560;
  let i=0;
  for(const u of battle.units){
   const p=portrait(document.querySelector('#battle-live [data-unit="'+u.key+'"]'));if(!p)continue;
   const sens=u.side==='ally'?-1:1;
   p.animate([{translate:`${70*sens}px -26px`,scale:'.8 1.2',opacity:0},{translate:'0 4px',scale:'1.12 .88',opacity:1,offset:.7},{translate:'0 0',scale:'1 1',opacity:1}],{duration:440,delay:i++*55,fill:'backwards',easing:'cubic-bezier(.3,.9,.4,1.2)'});
  }
 }
 function tourResolu(){
  const last=battle.last;if(!last)return;
  const precedents=pointsDeVie;pointsDeVie=new Map(battle.units.map(u=>[u.key,u.hp]));
  const tombes=battle.units.filter(u=>u.hp===0&&(precedents.get(u.key)??1)>0);
  const acteur=battle.units.find(u=>u.key===last.actor);
  const fx=battleFxFor(last,acteur?.hero),palette=fx?.element||'neutral';
  const live=document.getElementById('battle-live');
  const carteA=live.querySelector('[data-unit="'+last.actor+'"]'),carteC=live.querySelector('[data-unit="'+last.target+'"]');
  if(calme()){
   if(last.kind==='skill')jouer('competence');
   jouer(last.kind==='heal'?'soin':last.kind==='shield'?'bouclier':last.kind==='skill'?'lourd':'coup');
   if(tombes.length)jouer('ko');
   return;
  }
  for(const u of tombes)live.querySelector('[data-unit="'+u.key+'"]')?.classList.add('dl-tombe');
  let debut=0;
  if(last.kind==='skill'&&acteur&&vitesse()<4){debut=bandeau(acteur,palette);attente=performance.now()+debut;}
  else if(last.kind==='skill')jouer('competence');
  const impact=debut+(acteur?elan(carteA,carteC,acteur,last.kind,palette,debut):0);
  chiffre(carteC,impact);
  plusTard(()=>{if(carteC?.isConnected)encaisser(carteC,carteA,last,palette);},impact);
  for(const u of tombes){
   plusTard(()=>{
    const carte=live.querySelector('[data-unit="'+u.key+'"]'),p=portrait(carte);if(!p)return;
    carte.classList.remove('dl-tombe');
    p.animate([{scale:'1 1',translate:'0 0'},{scale:'1.28 .48',translate:'0 10px',offset:.45},{scale:'1.18 .56',translate:'0 9px'}],{duration:340,fill:'forwards',easing:'cubic-bezier(.5,0,.6,1.4)'});
    fumee(p);jouer('ko');
   },impact+90);
  }
 }

 /* ---------------- Points d'entrée (aucune règle modifiée) ---------------- */
 const baseImpact=renderBattleImpact;
 renderBattleImpact=function(){
  const ancienCombat=visualBattle,ancienTour=visualTurn;
  baseImpact();
  if(!battle||(visualBattle===ancienCombat&&visualTurn===ancienTour))return;
  try{
   if(visualBattle!==ancienCombat){nettoyer();entree();}
   else tourResolu();
  }catch{}
 };
 let minuteurAttente=null;
 const baseProgramme=scheduleBattle;
 scheduleBattle=function(){
  if(minuteurAttente){clearTimeout(minuteurAttente);minuteurAttente=null;}
  const reste=attente-performance.now();
  if(reste>16&&!calme()){minuteurAttente=setTimeout(()=>{minuteurAttente=null;baseProgramme();},reste);return;}
  baseProgramme();
 };
 const baseArret=stopBattleTimer;
 stopBattleTimer=function(){if(minuteurAttente){clearTimeout(minuteurAttente);minuteurAttente=null;}return baseArret();};

 // Le dernier coup et le K.-O. restent visibles un court instant avant le résultat.
 // Toute pression sur un bouton pendant ce délai enregistre le résultat immédiatement.
 let finEnAttente=null;
 const baseFin=finishBattle;
 function terminer(){
  if(!finEnAttente)return;
  clearTimeout(finEnAttente.id);const combat=finEnAttente.combat;finEnAttente=null;
  if(battle===combat&&!battleSaved){baseFin();feter();}
 }
 finishBattle=function(){
  if(calme()||!battle||battleScreen.hidden){baseFin();feter();return;}
  if(finEnAttente)return;
  finEnAttente={combat:battle,id:setTimeout(terminer,Math.max(300,1000/vitesse()))};
 };
 document.addEventListener('click',e=>{if(finEnAttente&&e.target instanceof Element&&e.target.closest('button,a,summary'))terminer();},true);

 function feter(){
  try{
   const resultat=document.getElementById('battle-result'),victoire=resultat.dataset.outcome==='victory';
   jouer(victoire?'victoire':'defaite');
   let rayons=resultat.querySelector('.dl-rayons');
   if(calme()){if(rayons)rayons.hidden=true;return;}
   const embleme=resultat.querySelector('.result-emblem');
   if(victoire&&embleme){
    if(!rayons){rayons=document.createElement('div');rayons.className='dl-rayons';rayons.setAttribute('aria-hidden','true');resultat.prepend(rayons);}
    rayons.hidden=false;rayons.style.top=Math.round(embleme.offsetTop+embleme.offsetHeight/2)+'px';rayons.style.translate='0 -50%';
    rayons.animate([{opacity:0,scale:.4},{opacity:1,scale:1}],{duration:600,easing:'ease-out'});
   }else if(rayons)rayons.hidden=true;
   embleme?.animate(victoire
    ?[{scale:.2,rotate:'-25deg',opacity:0},{scale:1.25,rotate:'6deg',opacity:1,offset:.55},{scale:1,rotate:'0deg',opacity:1}]
    :[{translate:'0 -18px',opacity:0},{translate:'0 0',opacity:1,offset:.5},{translate:'-5px 0',offset:.65},{translate:'5px 0',offset:.8},{translate:'0 0',opacity:1}],
    {duration:620,easing:'cubic-bezier(.2,.9,.3,1.2)'});
   document.getElementById('battle-result-title')?.animate([{scale:.6,opacity:0},{scale:1.08,opacity:1,offset:.6},{scale:1,opacity:1}],{duration:460,delay:120,fill:'backwards',easing:'ease-out'});
   const note=document.getElementById('battle-rating');
   if(note&&!note.closest('[hidden]')){
    const texte=note.textContent;
    if(texte&&!note.querySelector('.dl-etoile'))note.replaceChildren(...[...texte].map(ch=>{const s=document.createElement('span');s.className='dl-etoile';s.textContent=ch;return s;}));
    note.querySelectorAll('.dl-etoile').forEach((s,i)=>{
     s.animate([{scale:0,rotate:'-90deg',opacity:0},{scale:1.55,rotate:'12deg',opacity:1,offset:.6},{scale:1,rotate:'0deg',opacity:1}],{duration:420,delay:420+i*200,fill:'backwards',easing:'ease-out'});
     plusTard(()=>jouer('etoile',i),420+i*200+180);
    });
   }
   resultat.querySelectorAll('.battle-loot-card').forEach((c,i)=>c.animate([{translate:'0 18px',scale:.9,opacity:0},{translate:'0 0',scale:1,opacity:1}],{duration:380,delay:1000+i*120,fill:'backwards',easing:'cubic-bezier(.2,.9,.3,1.3)'}));
  }catch{}
 }
})();
