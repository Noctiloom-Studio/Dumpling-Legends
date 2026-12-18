// Dumpling Legends — noyau du nouveau jeu : rendu PixiJS, mise en page, temps, animations,
// textures générées, particules, profil (même clé et même format que l'interface classique)
// et navigation entre scènes. Les règles viennent des moteurs existants (*-engine.js), inchangés.
export const PIXI=window.PIXI;
export const FILTRES=window.PIXI?.filters||{};

/* ---------------- Événements ---------------- */
const canal=new EventTarget();
export const emettre=(nom,detail)=>canal.dispatchEvent(new CustomEvent(nom,{detail}));
export const ecouter=(nom,fn)=>{const h=e=>fn(e.detail);canal.addEventListener(nom,h);return ()=>canal.removeEventListener(nom,h);};

/* ---------------- Règles et profil ---------------- */
const CLE='dumpling-legends.profile.v1';
const invocation=createSummonEngine();
export const regles={
 invocation,
 heros:createHeroSystem(invocation.heroes,invocation.normalize),
 combat:createBattleEngine(),
 equipement:createEquipmentSystem(invocation.normalize),
 missions:createMissions(invocation.normalize)
};
regles.campagne=createCampaign(regles.combat,invocation.normalize);
regles.donjons=createDungeons(regles.combat,invocation.normalize);
regles.raids=createRaids(invocation.normalize);
regles.forge=createForge(invocation.normalize,regles.equipement);
regles.sauvegarde=createSaveTools(invocation.normalize);
regles.coffre=createIdle(invocation.normalize);
export const CLE_SAUVEGARDE=CLE;
export const etat={profil:charger()};
function charger(){try{return invocation.normalize(JSON.parse(localStorage.getItem(CLE)));}catch{return invocation.normalize(null);}}
export function enregistrer(suivant){
 const ancien=etat.profil;etat.profil=suivant;
 try{localStorage.setItem(CLE,JSON.stringify(suivant));}catch{etat.profil=ancien;return false;}
 emettre('profil',suivant);return true;
}
export const jourLocal=()=>{try{return localMissionDay();}catch{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}};
export const herosParId=id=>invocation.heroes.find(h=>h.id===id);
export const IMAGES_HEROS=id=>'assets/heroes/'+id+'.webp';
export const IMAGES_ENNEMIS={bandit:'assets/enemies/bandit.webp',wisp:'assets/enemies/wisp.webp',scout:'assets/enemies/scout.webp',shade:'assets/enemies/shade.webp',herbalist:'assets/enemies/herbalist.webp',boss10:'assets/enemies/boss10.webp',boss20:'assets/enemies/boss20.webp',boss30:'assets/enemies/boss30.webp'};
export function imageUnite(h){
 if(herosParId(h.id))return IMAGES_HEROS(h.id);
 const boss=/^boss(\d+)/.exec(h.id||'');if(boss)return IMAGES_ENNEMIS['boss'+boss[1]]||IMAGES_ENNEMIS.boss10;
 const raid=/^raid-(.+)$/.exec(h.id||'');if(raid)return 'assets/raids/'+raid[1]+'.webp';
 for(const k of ['bandit','wisp','scout','shade','herbalist'])if(h.name&&regles.combat.enemies.find(e=>e.id===k&&e.name===h.name))return IMAGES_ENNEMIS[k];
 const base=regles.combat.enemies.find(e=>(h.id||'').includes(e.id)||e.role===h.role&&e.element===h.element);
 return IMAGES_ENNEMIS[base?.id]||IMAGES_ENNEMIS.bandit;
}
export const ELEMENTS={
 Feu:{cle:'feu',couleurs:[0xfff3b0,0xffb347,0xff5a2e,0xc22d1d],css:'#ff7a3d'},
 Eau:{cle:'eau',couleurs:[0xe0f7ff,0x7fd3ff,0x2f8fe0,0x1a4fa0],css:'#4fb0f5'},
 Nature:{cle:'nature',couleurs:[0xf0ffc8,0xa8e86a,0x4cb34c,0x236b3a],css:'#78d05e'},
 Foudre:{cle:'foudre',couleurs:[0xffffff,0xfff27a,0xffd23a,0x9a6bff],css:'#ffd23a'},
 Glace:{cle:'glace',couleurs:[0xffffff,0xd6f7ff,0x8fdcff,0x4c9fdc],css:'#8fdcff'},
 Vent:{cle:'vent',couleurs:[0xf4fff9,0xb8f5dc,0x6fdcb0,0x2e9c7a],css:'#6fdcb0'},
 Terre:{cle:'terre',couleurs:[0xfff0c8,0xe2b06a,0xa8713a,0x6b4524],css:'#d39a5a'},
 Lune:{cle:'lune',couleurs:[0xffffff,0xf0e6ff,0xc7aaff,0x8a63d6],css:'#c7aaff'},
 Ombre:{cle:'ombre',couleurs:[0xefe0ff,0xb07aff,0x6c3fc2,0x2e1a55],css:'#a070f0'}
};
export const RARETES={R:{couleur:0x5fb4ff,css:'#5fb4ff',etoiles:3},SR:{couleur:0xc07aff,css:'#c07aff',etoiles:4},SSR:{couleur:0xffc94a,css:'#ffc94a',etoiles:5}};
export const elementDe=h=>ELEMENTS[h?.element]||ELEMENTS.Terre;
// Unité « boss » : boss de campagne, colosse de raid ou maître de donjon.
export const estBoss=h=>/^(boss|raid-)/.test(h?.id||'')||/^Maître /.test(h?.name||'');

/* ---------------- Mise en page ---------------- */
// Le jeu est composé en colonne portrait ; les décors couvrent toute la fenêtre.
export const vue={W:390,H:844,C:{x:0,w:390,h:844}};
const abonnesRedim=new Set();
export const surRedim=fn=>{abonnesRedim.add(fn);fn(vue);return ()=>abonnesRedim.delete(fn);};
function calculerVue(){
 const W=window.innerWidth,H=window.innerHeight;
 const w=Math.round(Math.min(W,Math.max(360,H*.6)));
 vue.W=W;vue.H=H;vue.C={x:Math.round((W-w)/2),w,h:H};
 const ui=document.getElementById('ui');
 if(ui){ui.style.left=vue.C.x+'px';ui.style.width=w+'px';}
 document.documentElement.style.setProperty('--colonne',w+'px');
 for(const fn of abonnesRedim)fn(vue);
}
export function couvrir(sprite,larg,haut,{x=0,y=0,ancreX=.5,ancreY=.5}={}){
 const t=sprite.texture;const s=Math.max(larg/t.width,haut/t.height);
 sprite.scale.set(s);sprite.anchor.set(ancreX,ancreY);sprite.position.set(x+larg*ancreX,y+haut*ancreY);return s;
}

/* ---------------- Temps et animations ---------------- */
export const horloge={echelle:1,t:0};
const animations=new Set();
export const ease={
 lin:t=>t,
 outQuad:t=>1-(1-t)*(1-t),
 inQuad:t=>t*t,
 outCubic:t=>1-Math.pow(1-t,3),
 inCubic:t=>t*t*t,
 inOutCubic:t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,
 outBack:t=>{const c=1.70158,c3=c+1;return 1+c3*Math.pow(t-1,3)+c*Math.pow(t-1,2);},
 outElastic:t=>t===0||t===1?t:Math.pow(2,-10*t)*Math.sin((t*10-.75)*(2*Math.PI)/3)+1,
 outBounce:t=>{const n=7.5625,d=2.75;if(t<1/d)return n*t*t;if(t<2/d)return n*(t-=1.5/d)*t+.75;if(t<2.5/d)return n*(t-=2.25/d)*t+.9375;return n*(t-=2.625/d)*t+.984375;}
};
// animer(durée ms, fn(t)) : fn reçoit l'avancement 0→1 (après l'ease). Le temps de jeu suit horloge.echelle,
// sauf avec {reel:true} (interface, transitions).
export function animer(duree,fn,{ease:e=ease.outCubic,delai=0,reel=false}={}){
 return new Promise(resolve=>{animations.add({duree:Math.max(1,duree),fn,e,delai,reel,t:0,resolve});});
}
export const attendre=(ms,opts={})=>animer(ms,()=>{},opts);
function majAnimations(dtReel){
 for(const a of animations){
  const dt=a.reel?dtReel:dtReel*horloge.echelle;
  if(a.delai>0){a.delai-=dt;if(a.delai>0)continue;}
  a.t+=dt;const k=Math.min(1,a.t/a.duree);
  try{a.fn(a.e(k),k);}catch(err){console.error(err);}
  if(k>=1){animations.delete(a);a.resolve();}
 }
}
export function annulerAnimations(){for(const a of animations)a.resolve();animations.clear();}
// Ressort amorti : décalage autour de 0 (étirements « gelée », reculs).
export class Ressort{
 constructor(raideur=260,amorti=14){this.k=raideur;this.d=amorti;this.x=0;this.v=0;}
 pousser(v){this.v+=v;return this;}
 maj(dt){const a=-this.k*this.x-this.d*this.v;this.v+=a*dt;this.x+=this.v*dt;if(Math.abs(this.x)<1e-4&&Math.abs(this.v)<1e-3){this.x=0;this.v=0;}return this.x;}
}
export const hasard=(a,b)=>a+Math.random()*(b-a);
export const choisir=l=>l[Math.floor(Math.random()*l.length)];

/* ---------------- Application PixiJS ---------------- */
export let app=null;
export const couches={};
const abonnesImage=new Set();
export const chaqueImage=fn=>{abonnesImage.add(fn);return ()=>abonnesImage.delete(fn);};
export async function demarrerRendu(){
 app=new PIXI.Application();
 await app.init({resizeTo:window,antialias:true,backgroundColor:0x160f25,resolution:Math.min(2,window.devicePixelRatio||1),autoDensity:true,preference:'webgl'});
 app.canvas.id='rendu';app.canvas.setAttribute('aria-hidden','true');
 document.body.prepend(app.canvas);
 couches.scene=new PIXI.Container();couches.effets=new PIXI.Container();
 app.stage.addChild(couches.scene,couches.effets);
 app.ticker.add(t=>{
  const dt=Math.min(50,t.deltaMS);horloge.t+=dt*horloge.echelle;
  majAnimations(dt);
  const s=dt/1000;for(const fn of abonnesImage)fn(s*horloge.echelle,s);
 });
 window.addEventListener('resize',calculerVue);calculerVue();
 genererTextures();
}

/* ---------------- Textures ---------------- */
export const tex={};
function toile(l,h,dessin){const c=document.createElement('canvas');c.width=l;c.height=h;dessin(c.getContext('2d'),l,h);return PIXI.Texture.from(c);}
function genererTextures(){
 tex.lueur=toile(128,128,(g,l)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.55)');r.addColorStop(.6,'rgba(255,255,255,.12)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,l,l);});
 tex.point=toile(32,32,(g)=>{const r=g.createRadialGradient(16,16,0,16,16,16);r.addColorStop(0,'#fff');r.addColorStop(.4,'rgba(255,255,255,.85)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,32,32);});
 tex.carre=toile(8,8,(g)=>{g.fillStyle='#fff';g.fillRect(0,0,8,8);});
 tex.petale=toile(32,24,(g)=>{const r=g.createLinearGradient(0,0,32,24);r.addColorStop(0,'#ffe3f1');r.addColorStop(.6,'#ff9ccc');r.addColorStop(1,'#e8619f');g.fillStyle=r;g.beginPath();g.moveTo(2,12);g.bezierCurveTo(8,0,24,0,30,9);g.lineTo(26,12);g.lineTo(30,15);g.bezierCurveTo(24,24,8,24,2,12);g.fill();});
 tex.etincelle=toile(64,64,(g)=>{g.translate(32,32);const r=g.createRadialGradient(0,0,0,0,0,30);r.addColorStop(0,'#fff');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;for(const a of [0,Math.PI/2]){g.save();g.rotate(a);g.beginPath();g.moveTo(-30,0);g.quadraticCurveTo(0,-3,30,0);g.quadraticCurveTo(0,3,-30,0);g.fill();g.restore();}g.beginPath();g.arc(0,0,5,0,7);g.fill();});
 tex.anneau=toile(256,256,(g)=>{g.translate(128,128);for(let i=0;i<3;i++){g.beginPath();g.arc(0,0,118-i*3,0,7);g.strokeStyle=`rgba(255,255,255,${.9-i*.3})`;g.lineWidth=6-i*2;g.stroke();}const r=g.createRadialGradient(0,0,90,0,0,124);r.addColorStop(0,'rgba(255,255,255,0)');r.addColorStop(1,'rgba(255,255,255,.35)');g.fillStyle=r;g.beginPath();g.arc(0,0,124,0,7);g.fill();});
 tex.trainee=toile(256,32,(g)=>{const r=g.createLinearGradient(0,0,256,0);r.addColorStop(0,'rgba(255,255,255,0)');r.addColorStop(.85,'rgba(255,255,255,.9)');r.addColorStop(1,'rgba(255,255,255,1)');g.fillStyle=r;g.beginPath();g.moveTo(0,16);g.lineTo(240,6);g.quadraticCurveTo(256,16,240,26);g.closePath();g.fill();});
 tex.fumee=toile(96,96,(g)=>{for(let i=0;i<7;i++){const x=48+Math.cos(i)*16,y=48+Math.sin(i*1.7)*14,r=g.createRadialGradient(x,y,0,x,y,30);r.addColorStop(0,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,96,96);}});
 tex.ombre=toile(128,48,(g)=>{const r=g.createRadialGradient(64,24,0,64,24,64);r.addColorStop(0,'rgba(10,4,20,.7)');r.addColorStop(.6,'rgba(10,4,20,.3)');r.addColorStop(1,'rgba(10,4,20,0)');g.setTransform(1,0,0,.375,0,15);g.fillStyle=r;g.fillRect(0,-40,128,128);});
 tex.rayons=toile(512,512,(g)=>{g.translate(256,256);const n=18;for(let i=0;i<n;i++){g.save();g.rotate(i*Math.PI*2/n);const r=g.createLinearGradient(0,0,0,-256);r.addColorStop(0,'rgba(255,255,255,.9)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.beginPath();g.moveTo(0,0);g.lineTo(-22,-256);g.lineTo(22,-256);g.closePath();g.fill();g.restore();}});
 tex.faisceau=toile(64,512,(g)=>{const r=g.createLinearGradient(0,0,64,0);r.addColorStop(0,'rgba(255,255,255,0)');r.addColorStop(.5,'rgba(255,255,255,1)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,512);const v=g.createLinearGradient(0,0,0,512);v.addColorStop(0,'rgba(0,0,0,1)');v.addColorStop(.25,'rgba(0,0,0,0)');v.addColorStop(.8,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,1)');g.globalCompositeOperation='destination-out';g.fillStyle=v;g.fillRect(0,0,64,512);});
 tex.vitesse=toile(512,512,(g)=>{g.translate(256,256);for(let i=0;i<70;i++){const a=Math.random()*Math.PI*2,r0=60+Math.random()*80,r1=r0+120+Math.random()*120;g.strokeStyle=`rgba(255,255,255,${.25+Math.random()*.5})`;g.lineWidth=1+Math.random()*3;g.beginPath();g.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);g.lineTo(Math.cos(a)*r1,Math.sin(a)*r1);g.stroke();}});
 tex.croissant=toile(256,256,(g)=>{g.translate(128,128);g.fillStyle='#fff';g.beginPath();g.arc(0,0,110,-.9,.9);g.arc(-28,0,96,.95,-.95,true);g.closePath();g.fill();});
 tex.runes=toile(512,512,(g)=>{g.translate(256,256);g.strokeStyle='#fff';g.fillStyle='#fff';g.lineWidth=4;for(const r of [240,200,120]){g.beginPath();g.arc(0,0,r,0,7);g.stroke();}g.lineWidth=2;g.beginPath();g.arc(0,0,228,0,7);g.stroke();for(let i=0;i<24;i++){g.save();g.rotate(i*Math.PI/12);g.fillRect(-3,-224,6,14);g.translate(0,-212);g.rotate(Math.PI/4);g.strokeRect(-5,-5,10,10);g.restore();}for(let i=0;i<6;i++){g.save();g.rotate(i*Math.PI/3);g.beginPath();g.moveTo(0,-200);g.lineTo(173,100);g.stroke();g.restore();}for(let i=0;i<12;i++){g.save();g.rotate(i*Math.PI/6+.13);g.beginPath();g.arc(0,-160,9,0,7);g.stroke();g.restore();}});
}

/* ---------------- Particules ---------------- */
// Un émetteur léger : chaque particule est un sprite recyclé.
export class Particules extends PIXI.Container{
 constructor(){super();this.vivantes=[];this.reserve=[];this.eventMode='none';}
 emettre({x,y,n=12,texture=tex.point,couleurs=[0xffffff],vitesse=[60,180],angle=[0,Math.PI*2],vie=[.5,1],taille=[.15,.35],gravite=0,frottement=.985,fondu=true,retrecir=true,rotation=[-3,3],additif=true,etirer=0,dispersion=0,alpha=1,boucle=null}={}){
  for(let i=0;i<n;i++){
   const s=this.reserve.pop()||new PIXI.Sprite();s.texture=texture;s.anchor.set(.5);s.blendMode=additif?'add':'normal';
   const a=hasard(angle[0],angle[1]),v=hasard(vitesse[0],vitesse[1]),k=hasard(taille[0],taille[1]);
   s.position.set(x+hasard(-dispersion,dispersion),y+hasard(-dispersion,dispersion));s.tint=choisir(couleurs);s.alpha=alpha;s.scale.set(k);s.rotation=Math.random()*6.28;s.visible=true;
   const p={s,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vie:hasard(vie[0],vie[1]),t:0,k,g:gravite,f:frottement,fondu,retrecir,vr:hasard(rotation[0],rotation[1]),etirer,alpha,boucle};
   p.max=p.vie;this.addChild(s);this.vivantes.push(p);
  }
 }
 maj(dt){
  const suite=[];
  for(const p of this.vivantes){
   p.t+=dt;if(p.t>=p.max){p.s.visible=false;this.removeChild(p.s);this.reserve.push(p.s);continue;}
   p.vx*=Math.pow(p.f,dt*60);p.vy=p.vy*Math.pow(p.f,dt*60)+p.g*dt;p.s.x+=p.vx*dt;p.s.y+=p.vy*dt;
   const k=p.t/p.max;
   if(p.boucle)p.boucle(p,k,dt);
   if(p.etirer){p.s.rotation=Math.atan2(p.vy,p.vx);p.s.scale.set(p.k*(1+Math.hypot(p.vx,p.vy)*p.etirer),p.k*(p.retrecir?1-k:1));}
   else{p.s.rotation+=p.vr*dt;if(p.retrecir)p.s.scale.set(p.k*(1-k*.8));}
   if(p.fondu)p.s.alpha=p.alpha*(k<.15?k/.15:1-(k-.15)/.85);
   suite.push(p);
  }
  this.vivantes=suite;
 }
 vider(){for(const p of this.vivantes){this.removeChild(p.s);this.reserve.push(p.s);}this.vivantes=[];}
}

/* ---------------- Chargement ---------------- */
export async function chargerImages(urls,progres){
 const uniques=[...new Set(urls)];
 await PIXI.Assets.load(uniques,p=>progres?.(p));
}
export const texture=url=>PIXI.Assets.get(url)||PIXI.Texture.from(url);

/* ---------------- Interface HTML ---------------- */
export const $=(sel,racine=document)=>racine.querySelector(sel);
export const $$=(sel,racine=document)=>[...racine.querySelectorAll(sel)];
export function el(tag,attrs={},...enfants){
 const n=document.createElement(tag);
 for(const [k,v] of Object.entries(attrs||{})){
  if(v==null||v===false)continue;
  if(k==='class')n.className=v;else if(k==='style'&&typeof v==='object')Object.assign(n.style,v);
  else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else if(k==='html')n.innerHTML=v;else n.setAttribute(k,v===true?'':v);
 }
 for(const c of enfants.flat())if(c!=null&&c!==false)n.append(c instanceof Node?c:document.createTextNode(c));
 return n;
}
export const nombre=n=>Number(n).toLocaleString('fr-FR');
export function toast(texte,{duree=2400,type=''}={}){
 const zone=$('#toasts');if(!zone)return;
 const t=el('div',{class:'toast '+type,role:'status'},texte);zone.append(t);
 t.animate([{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:220,easing:'ease-out'});
 setTimeout(()=>{t.animate([{opacity:1},{opacity:0,translate:'0 -8px'}],{duration:260,fill:'forwards'}).finished.then(()=>t.remove());},duree);
}
// Compteur qui défile jusqu'à sa nouvelle valeur.
export function compter(noeud,valeur,{duree=700}={}){
 const depart=Number(noeud.dataset.valeur||valeur);noeud.dataset.valeur=valeur;
 if(depart===valeur){noeud.textContent=nombre(valeur);return;}
 animer(duree,t=>{noeud.textContent=nombre(Math.round(depart+(valeur-depart)*t));},{reel:true});
}

/* ---------------- Scènes ---------------- */
const scenes={};let courante=null,enTransition=false,enAttente=null;
export const sceneCourante=()=>courante;
export function declarerScene(nom,scene){scenes[nom]=scene;}
// Transition en iris : un voile prune se referme en cercle puis se rouvre sur la nouvelle scène.
export async function allerA(nom,params={},{transition=true}={}){
 // Une demande faite pendant une transition est jouée juste après (le dernier choix l'emporte).
 if(enTransition){enAttente=[nom,params];return;}enTransition=true;
 const voile=$('#voile');
 try{
  if(transition&&courante){voile.hidden=false;await voile.animate([{clipPath:'circle(0% at 50% 50%)'},{clipPath:'circle(150% at 50% 50%)'}],{duration:340,easing:'cubic-bezier(.6,0,.4,1)',fill:'forwards'}).finished;}
  if(courante){await scenes[courante].sortir?.();couches.scene.removeChildren();}
  horloge.echelle=1;
  courante=nom;document.body.dataset.scene=nom;
  await scenes[nom].entrer(params);
  if(transition&&!voile.hidden){await voile.animate([{clipPath:'circle(150% at 50% 50%)'},{clipPath:'circle(0% at 50% 50%)'}],{duration:420,easing:'cubic-bezier(.6,0,.4,1)',fill:'forwards'}).finished;voile.hidden=true;}
 }finally{enTransition=false;}
 if(enAttente){const [n,p]=enAttente;enAttente=null;if(n!==courante||Object.keys(p).length)await allerA(n,p);}
}
