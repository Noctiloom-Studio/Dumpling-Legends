// Champ de bataille : les règles restent celles de battle-engine.js ; cette scène les met en scène.
// Les ultimes se déclenchent en touchant un portrait chargé (ou automatiquement en mode AUTO).
import {PIXI,FILTRES,couches,vue,surRedim,texture,tex,Particules,animer,attendre,ease,Ressort,hasard,choisir,chaqueImage,horloge,declarerScene,allerA,$,el,nombre,toast,etat,regles,enregistrer,herosParId,IMAGES_HEROS,imageUnite,elementDe,ELEMENTS,estBoss} from './noyau.js';
import {jouer,jouerMusique} from './audio.js';
import {icone} from './icones.js';
import {prochaineEtape} from './campagne.js';
import {FONDS_DONJONS,FONDS_RAIDS} from './donjons.js';

const CORPS=new Set(['Gardien','Combattant','Assassin','Boss']);
const MECANIQUES={flame:'Tempête de cendres',shell:'Carapace ancestrale',drain:'Éclipse'};
const COMPETENCES={Gardien:'Rempart',Soigneur:'Souffle vital',Assassin:'Frappe furtive',Archer:'Flèche précise',Mage:'Éclat arcanique',Combattant:'Assaut'};
const BANDEAUX=['assets/ui/adventure-lanterns-illustration.webp','assets/ui/adventure-mist-illustration.webp','assets/ui/adventure-celestial-illustration.webp'];
export const enCombat=()=>!!b;

// Accès en lecture pour les tests automatisés (aucune règle modifiable par ce biais).
globalThis.dumplingTest=Object.freeze({combat:()=>b});
let racine,decor,terrain,sol,effets,textes,surCouche,onde,b,rencontre,params0,unites=new Map(),vitesse=1,auto=false,pause=false,file=[],degats=new Map(),jeton=0,secousse=0,desabonner=[],ambiance;

// Une rencontre décrit ce qui change d'un mode à l'autre : adversaires, décor, règlement, suite.
function creerRencontre(p){
 if(p.mode==='donjon'){
  const d=regles.donjons.get(p.id,p.niveau);
  return {titre:d.name,sous:'Donjon · '+d.difficulty,fond:FONDS_DONJONS[p.id],ambiance:{forge:'braises',jade:'lucioles',moon:'etoiles',treasure:'etincelles'}[p.id],mission:'dungeon',
   ennemis:regles.donjons.enemies(p.id,p.niveau),regler:(pr,bt)=>regles.donjons.settle(pr,p.id,p.niveau,bt),
   suivante:()=>p.niveau<5&&regles.donjons.unlocked(etat.profil,p.id,p.niveau+1)?{...p,niveau:p.niveau+1}:null,
   carte:q=>allerA('donjons',{id:p.id,niveau:(q||p).niveau})};
 }
 if(p.mode==='raid'){
  const d=regles.raids.get(p.id,p.niveau);
  return {titre:d.name,sous:'Raid · '+d.difficulty,fond:FONDS_RAIDS[p.id],ambiance:{oni:'braises',turtle:'lucioles','moon-dragon':'etoiles'}[p.id],mission:'raid',raid:true,
   ennemis:regles.raids.enemies(p.id,p.niveau),regler:(pr,bt)=>regles.raids.settle(pr,p.id,p.niveau,bt),
   suivante:()=>p.niveau<3&&regles.raids.unlocked(etat.profil,p.id,p.niveau+1)?{...p,niveau:p.niveau+1}:null,
   carte:q=>allerA('raids',{id:p.id,niveau:(q||p).niveau})};
 }
 const e=regles.campagne.get(p.etape);
 return {titre:e.name,sous:`Chapitre ${e.chapter} · ${e.chapter}-${e.level}`,fond:BANDEAUX[e.chapter-1],ambiance:['petales','lucioles','etoiles'][e.chapter-1],
  ennemis:regles.campagne.enemies(e.id),regler:(pr,bt)=>regles.campagne.settle(pr,e.id,bt),
  suivante:()=>{const n=regles.campagne.get(e.id+1);return n&&regles.campagne.unlocked(etat.profil,n.id)?{mode:'campagne',etape:n.id}:null;},
  carte:q=>allerA('campagne',{etape:(q||{etape:e.id}).etape})};
}

declarerScene('combat',{
 async entrer(params){
  params0=params.mode?params:{mode:'campagne',etape:params.etape};
  rencontre=creerRencontre(params0);
  const p=etat.profil;
  const equipe=p.team.map(h=>({hero:herosParId(h),stats:regles.heros.stats(h,p)}));
  b=regles.combat.start(equipe,rencontre.ennemis);b.auto=false;
  file=[];degats=new Map();pause=false;secousse=0;horloge.echelle=vitesse;
  jouerMusique('combat');
  racine=new PIXI.Container();couches.scene.addChild(racine);
  decor=new PIXI.Container();terrain=new PIXI.Container();terrain.sortableChildren=true;
  sol=new PIXI.Container();effets=new Particules();textes=new PIXI.Container();surCouche=new PIXI.Container();ambiance=new Particules();
  if(FILTRES.ShockwaveFilter){onde=new FILTRES.ShockwaveFilter({center:{x:0,y:0},amplitude:26,wavelength:140,speed:700,brightness:1.1,radius:-1,time:10});}
  racine.addChild(decor,sol,ambiance,terrain,effets,textes,surCouche);
  construireDecor();
  unites=new Map();
  for(const u of b.units)unites.set(u.key,creerUnite(u));
  placer();
  dessinerInterface();
  desabonner.push(surRedim(()=>{construireDecor();placer();}));
  let temps=0;
  desabonner.push(chaqueImage((dt,dtReel)=>{
   temps+=dt;
   // L'onde de choc ne coûte rien hors de ses 1,2 s d'existence.
   if(onde){if(onde.time<1.2){onde.time+=dtReel;if(!racine.filters?.length)racine.filters=[onde];}else if(racine.filters?.length)racine.filters=null;}
   for(const U of unites.values())animerUnite(U,dt,temps);
   effets.maj(dt);ambiance.maj(dt);
   if(Math.random()<dtReel*6)emettreAmbiance();
   if(secousse>.3){racine.position.set(hasard(-secousse,secousse),hasard(-secousse,secousse));secousse*=Math.pow(.0025,dtReel);}else racine.position.set(0,0);
  }));
  const j=++jeton;
  boucle(j);
 },
 async sortir(){
  jeton++;for(const d of desabonner)d();desabonner=[];horloge.echelle=1;
  const e=$('#ecran-combat');e.hidden=true;e.replaceChildren();
  racine.destroy({children:true});unites.clear();
 }
});

/* ---------------- Décor : illustration du chapitre reflétée sur un sol poli ---------------- */
function toileDegrade(arrets){const c=document.createElement('canvas');c.width=4;c.height=256;const g=c.getContext('2d'),d=g.createLinearGradient(0,0,0,256);for(const [o,col] of arrets)d.addColorStop(o,col);g.fillStyle=d;g.fillRect(0,0,4,256);return PIXI.Texture.from(c);}
function construireDecor(){
 if(decor.isCachedAsTexture)decor.cacheAsTexture(false);
 decor.removeChildren().forEach(c=>c.destroy());sol.removeChildren().forEach(c=>c.destroy());
 const {W,H}=vue,horizon=H*.36,t=texture(rencontre.fond);
 const s=Math.max(W/t.width,(H*.44)/t.height);
 const ciel=new PIXI.Sprite(t);ciel.anchor.set(.5,1);ciel.scale.set(s);ciel.position.set(W/2,horizon+H*.06);
 const reflet=new PIXI.Sprite(t);reflet.anchor.set(.5,1);reflet.scale.set(s,-s*.75);reflet.position.set(W/2,horizon+H*.06);reflet.alpha=.32;reflet.tint=0x9a80c8;
 reflet.filters=[new PIXI.BlurFilter({strength:5,quality:2})];
 const voile=new PIXI.Sprite(toileDegrade([[0,'rgba(22,15,37,0)'],[.08,'rgba(22,15,37,.45)'],[.6,'rgba(16,9,28,.82)'],[1,'rgba(10,5,18,.96)']]));voile.position.set(0,horizon+H*.02);voile.width=W;voile.height=H-horizon;
 const haut=new PIXI.Sprite(toileDegrade([[0,'rgba(12,6,22,.7)'],[1,'rgba(12,6,22,0)']]));haut.width=W;haut.height=H*.14;
 const brume=new PIXI.Sprite(tex.lueur);brume.anchor.set(.5);brume.position.set(W/2,horizon+H*.06);brume.scale.set(W/40,H/260);brume.tint=0xb48cff;brume.alpha=.28;brume.blendMode='add';
 const grille=new PIXI.Graphics(),fuite={x:W/2,y:horizon-H*.12},bas=H*1.05;
 for(let i=-9;i<=9;i++){const x=W/2+i*W*.16;grille.moveTo(fuite.x+(x-fuite.x)*((horizon+H*.06-fuite.y)/(bas-fuite.y)),horizon+H*.06).lineTo(x,bas);}
 for(let k=1;k<9;k++){const f=Math.pow(k/9,1.8),y=horizon+H*.06+(bas-horizon-H*.06)*f;grille.moveTo(0,y).lineTo(W,y);}
 grille.stroke({width:1.2,color:0xf0c062,alpha:.11});grille.blendMode='add';
 decor.addChild(ciel,reflet,voile,brume,grille,haut);
 // Décor fixe (reflet flouté compris) : rendu une fois puis réutilisé.
 decor.cacheAsTexture?.(true);
}
function emettreAmbiance(){
 const {W,H}=vue;
 const a=rencontre.ambiance;
 if(a==='braises')ambiance.emettre({x:hasard(0,W),y:H*hasard(.6,1),n:1,texture:tex.point,couleurs:[0xffb347,0xff7a3d,0xffe08a],vitesse:[30,70],angle:[-1.9,-1.25],vie:[2,3.5],taille:[.2,.4],frottement:1,retrecir:true,boucle:(p,k,d)=>{p.vx+=Math.sin(p.t*3+p.k*30)*30*d;}});
 else if(a==='etincelles')ambiance.emettre({x:hasard(0,W),y:hasard(H*.3,H*.9),n:1,texture:tex.etincelle,couleurs:[0xffe08a,0xffffff],vitesse:[0,6],vie:[.8,1.6],taille:[.1,.25],frottement:1,retrecir:false,boucle:(p,k)=>{p.s.alpha=Math.sin(Math.PI*k);}});
 else if(a==='petales')ambiance.emettre({x:hasard(-40,W),y:-10,n:1,texture:tex.petale,couleurs:[0xffffff,0xffd6ea],vitesse:[40,70],angle:[.9,1.3],vie:[H/55,H/40],taille:[.35,.7],frottement:1,additif:false,retrecir:false,alpha:.8,boucle:p=>{p.vx=45+Math.sin(p.t*1.6+p.k*9)*35;p.s.scale.y=p.k*Math.abs(Math.sin(p.t*3+p.k*5));}});
 else if(a==='lucioles')ambiance.emettre({x:hasard(0,W),y:hasard(H*.35,H*.9),n:1,texture:tex.point,couleurs:[0xd8ff8a,0x9ff0ff],vitesse:[5,15],vie:[2,4],taille:[.25,.45],frottement:1,retrecir:false,boucle:(p,k,d)=>{p.vx+=Math.sin(p.t*2+p.k*40)*16*d;p.vy+=Math.cos(p.t*1.6+p.k*30)*16*d;p.s.alpha=Math.sin(Math.PI*k)*.8;}});
 else ambiance.emettre({x:hasard(0,W),y:hasard(H*.2,H*.9),n:1,texture:tex.etincelle,couleurs:[0xffffff,0xbfe8ff,0xffe9a6],vitesse:[0,8],vie:[1,2],taille:[.08,.2],frottement:1,retrecir:false,boucle:(p,k)=>{p.s.alpha=Math.sin(Math.PI*k);}});
}

/* ---------------- Unités ---------------- */
function creerUnite(u){
 const c=new PIXI.Container(),el2=elementDe(u.hero);
 const lueurSol=new PIXI.Sprite(tex.lueur);lueurSol.anchor.set(.5);lueurSol.blendMode='add';lueurSol.tint=el2.couleurs[2];lueurSol.alpha=u.side==='ally'?.45:.3;
 const ombre=new PIXI.Sprite(tex.ombre);ombre.anchor.set(.5);
 const s=new PIXI.Sprite(texture(imageUnite(u.hero.id?u.hero:u.hero)));s.anchor.set(.5,.92);
 const blanc=new PIXI.Sprite(s.texture);blanc.anchor.set(.5,.92);blanc.blendMode='add';blanc.alpha=0;
 const corps=new PIXI.Container();corps.addChild(s,blanc);
 const barres=new PIXI.Graphics(),bulle=new PIXI.Graphics();bulle.alpha=0;
 c.addChild(lueurSol,ombre,corps,bulle,barres);
 terrain.addChild(c);
 const boss=estBoss(u.hero),colosse=/^raid-/.test(u.hero.id||'');
 return {u,c,s,blanc,corps,ombre,lueurSol,barres,bulle,boss,colosse,ressort:new Ressort(240,10),penche:new Ressort(120,9),pv:u.hp,trainee:u.hp,bouclierVu:0,phase:Math.random()*6,ko:false,deplace:false,cote:u.side};
}
function placer(){
 const {W,H,C}=vue;
 // En paysage, la bataille s'étale sur une zone plus large que la colonne d'interface.
 const paysage=W>H*1.05,zw=paysage?Math.min(W,H*1.3):C.w,zx=(W-zw)/2,base=paysage?H*.72:C.w*Math.min(1.25,H/C.w/1.9);
 const rangs={ally:[[],[]],enemy:[[],[]]};
 for(const U of unites.values()){const r=rangs[U.cote],avant=CORPS.has(U.u.hero.role)||U.boss;(avant?r[0]:r[1]).push(U);}
 for(const cote of ['ally','enemy']){
  let [avant,arriere]=rangs[cote];
  while(avant.length>3)arriere.unshift(avant.pop());while(arriere.length>3)avant.push(arriere.shift());
  if(!avant.length&&arriere.length>1)avant.push(arriere.pop());
  const ys=cote==='ally'?[.665,.79]:[.515,.425];
  [avant,arriere].forEach((rang,i)=>{
   const xs=rang.length===1?[.5]:rang.length===2?[.3,.7]:[.18,.5,.82];
   rang.forEach((U,j)=>{
    U.x=zx+zw*xs[j];U.y=H*ys[i];
    const hauteur=(cote==='ally'?(i?.255:.27):(i?.2:.225))*base*(U.colosse?2.15:U.boss?1.75:1);
    U.k=hauteur/U.s.texture.height;
    U.c.position.set(U.x,U.y);U.c.zIndex=U.y;
    U.ombre.scale.set(U.k*1.7,U.k*1.7);U.lueurSol.scale.set(U.k*5.2,U.k*1.7);U.lueurSol.y=2;
    U.hauteur=hauteur;dessinerBarres(U,true);
   });
  });
 }
}
function dessinerBarres(U,force){
 const u=U.u,l=Math.max(44,Math.min(74,U.hauteur*.58)),y=-U.hauteur*.9-6;
 if(!force&&Math.abs(U.pv-U.dernierPv)<.5&&Math.abs(U.trainee-U.derniereTrainee)<.5&&U.bouclierVu===u.shield&&U.derniereEnergie===u.energy)return;
 U.dernierPv=U.pv;U.derniereTrainee=U.trainee;U.bouclierVu=u.shield;U.derniereEnergie=u.energy;
 const g=U.barres.clear();if(U.ko||U.boss&&U.cote==='enemy')return;
 g.roundRect(-l/2-2,y-2,l+4,11,4).fill({color:0x120a1d,alpha:.85});
 g.roundRect(-l/2,y,l*Math.max(0,U.trainee/u.maxHp),7,3).fill(0xfff0b0);
 g.roundRect(-l/2,y,l*Math.max(0,U.pv/u.maxHp),7,3).fill(U.cote==='ally'?0x58d66a:0xf0564a);
 if(u.shield>0)g.roundRect(-l/2,y,Math.min(l,l*u.shield/u.maxHp),3,1.5).fill(0xbfe8ff);
 if(U.cote==='ally'){g.roundRect(-l/2,y+8,l,3,1.5).fill({color:0x120a1d,alpha:.8});g.roundRect(-l/2,y+8,l*u.energy/100,3,1.5).fill(u.energy>=100?0xffe08a:0xf0a53a);}
}
function animerUnite(U,dt,temps){
 const r=U.ressort.maj(dt),pen=U.penche.maj(dt),resp=U.ko?0:Math.sin(temps*(U.boss?1.6:2.6)+U.phase)*.022;
 U.corps.scale.set(U.k*(1-r*.16-resp*.5),U.k*(1+r*.16+resp));U.corps.skew.x=pen*.25;
 if(U.blanc.alpha>0)U.blanc.alpha=Math.max(0,U.blanc.alpha-dt*5);
 U.pv+=(U.u.hp-U.pv)*Math.min(1,dt*14);U.trainee+=(U.u.hp-U.trainee)*Math.min(1,dt*(U.trainee>U.pv+1?2.2:14));
 if(!U.ko&&U.u.shield>0){U.bulle.alpha=.55+Math.sin(temps*4)*.15;}else U.bulle.alpha=Math.max(0,U.bulle.alpha-dt*3);
 U.lueurSol.alpha=(U.ko?0:(U.cote==='ally'?.4:.26))+Math.sin(temps*2+U.phase)*.06;
 dessinerBarres(U);
}
function dessinerBulle(U,couleur=0x9fd8ff){
 const g=U.bulle.clear(),r=U.hauteur*.62,cy=-U.hauteur*.48;
 const pts=[];for(let i=0;i<6;i++){const a=Math.PI/6+i*Math.PI/3;pts.push(Math.cos(a)*r,cy+Math.sin(a)*r*1.05);}
 g.poly(pts).fill({color:couleur,alpha:.16}).stroke({width:3,color:couleur,alpha:.9});
 g.blendMode='add';
}

/* ---------------- Effets ---------------- */
const centre=U=>({x:U.c.x,y:U.c.y-U.hauteur*.45});
function nombreFlottant(U,texteVal,{couleur=0xffffff,grand=false,taille=null}={}){
 const t=new PIXI.Text({text:texteVal,style:{fontFamily:'Lilita One',fontSize:taille||(grand?40:28),fill:couleur,stroke:{color:0x2a0f1e,width:grand?7:5},dropShadow:{color:0x000000,alpha:.5,distance:3,blur:2,angle:Math.PI/2}}});
 t.anchor.set(.5);const p=centre(U);t.position.set(p.x+hasard(-14,14),p.y-U.hauteur*.25);t.scale.set(.2);textes.addChild(t);
 const y0=t.y;
 animer(900,(k,raw)=>{const pop=raw<.18?ease.outBack(raw/.18)*1.35:1.35-(Math.min(1,(raw-.18)/.2))*.35;t.scale.set(pop);t.y=y0-raw*48;t.alpha=raw>.7?1-(raw-.7)/.3:1;},{ease:ease.lin}).then(()=>t.destroy());
}
function eclair(U,force=1){U.blanc.alpha=Math.min(1,.85*force);}
function explosion(x,y,palette,force=1){
 effets.emettre({x,y,n:Math.round(18*force),texture:tex.etincelle,couleurs:palette,vitesse:[120*force,380*force],vie:[.35,.75],taille:[.2,.5*force],frottement:.92,gravite:200});
 effets.emettre({x,y,n:Math.round(10*force),texture:tex.carre,couleurs:palette,vitesse:[80,260*force],vie:[.4,.8],taille:[.6,1.3],frottement:.93,gravite:520,additif:false,rotation:[-8,8]});
 const a=new PIXI.Sprite(tex.anneau);a.anchor.set(.5);a.blendMode='add';a.tint=palette[1];a.position.set(x,y);effets.addChild(a);
 const l=new PIXI.Sprite(tex.lueur);l.anchor.set(.5);l.blendMode='add';l.tint=palette[1];l.position.set(x,y);effets.addChild(l);
 animer(420,k=>{a.scale.set(.1+k*.75*force,(.1+k*.75*force)*.6);a.alpha=1-k;l.scale.set(2.5*force*(1-k*.5));l.alpha=1-k;},{ease:ease.outCubic}).then(()=>{a.destroy();l.destroy();});
}
function entaille(U,palette,angle=-.6,grand=false){
 const p=centre(U),s=new PIXI.Sprite(tex.croissant);s.anchor.set(.5);s.blendMode='add';s.tint=palette[1];s.position.set(p.x,p.y);s.rotation=angle;effets.addChild(s);
 const k0=U.hauteur/256*(grand?1.5:1.05);
 animer(260,k=>{s.scale.set(k0*(.6+k*.6));s.alpha=1-k*k;s.rotation=angle+k*.9;},{ease:ease.outCubic}).then(()=>s.destroy());
}
function fantome(U){
 const g=new PIXI.Sprite(U.s.texture);g.anchor.set(.5,.92);g.scale.copyFrom(U.corps.scale);g.position.copyFrom(U.c.position);g.tint=elementDe(U.u.hero).couleurs[1];g.alpha=.45;g.blendMode='add';g.zIndex=U.c.zIndex-1;terrain.addChild(g);
 animer(260,k=>{g.alpha=.45*(1-k);},{ease:ease.lin}).then(()=>g.destroy());
}
function lancer(de,vers,palette,{duree=260,taille=1,fleche=false,arc=30}={}){
 return new Promise(resolve=>{
  const a=centre(de),z=centre(vers);
  const tete=new PIXI.Container();
  if(fleche){const f=new PIXI.Sprite(tex.trainee);f.anchor.set(1,.5);f.tint=palette[0];f.blendMode='add';f.scale.set(.45*taille,.8*taille);tete.addChild(f);}
  else{const l=new PIXI.Sprite(tex.lueur);l.anchor.set(.5);l.tint=palette[1];l.blendMode='add';l.scale.set(.55*taille);const c=new PIXI.Sprite(tex.point);c.anchor.set(.5);c.scale.set(.9*taille);c.blendMode='add';tete.addChild(l,c);}
  effets.addChild(tete);let px=a.x,py=a.y;
  animer(duree,k=>{
   const x=a.x+(z.x-a.x)*k,y=a.y+(z.y-a.y)*k-Math.sin(Math.PI*k)*arc;
   tete.position.set(x,y);tete.rotation=Math.atan2(y-py,x-px);px=x;py=y;
   effets.emettre({x,y,n:fleche?1:2,texture:tex.point,couleurs:palette,vitesse:[5,30],vie:[.2,.4],taille:[.2*taille,.45*taille],frottement:.9});
  },{ease:ease.inQuad}).then(()=>{tete.destroy({children:true});resolve();});
 });
}
function secouer(force){secousse=Math.max(secousse,force);}
function ondeDeChoc(x,y){if(!onde)return;onde.center={x,y};onde.time=0;}

/* ---------------- Gestes ---------------- */
async function ruee(A,C,palette,{teleport=false}={}){
 const x0=A.x,y0=A.y,dir=Math.sign(C.y-A.y)||1;
 const cx=C.x,cy=C.y-dir*C.hauteur*.32;
 A.ressort.pousser(-1.6);
 if(teleport){
  effets.emettre({x:A.x,y:A.y-A.hauteur*.4,n:14,texture:tex.fumee,couleurs:[0x6c3fc2,0x2e1a55],vitesse:[30,90],vie:[.3,.5],taille:[.2,.35],additif:false,alpha:.7});
  A.c.alpha=0;await attendre(110);A.c.position.set(cx+(cx<vue.C.x+vue.C.w/2?40:-40),cy);A.c.zIndex=cy+1;A.c.alpha=1;A.ressort.pousser(2);
  effets.emettre({x:A.c.x,y:A.c.y-A.hauteur*.4,n:14,texture:tex.fumee,couleurs:[0x6c3fc2,0x2e1a55],vitesse:[30,90],vie:[.3,.5],taille:[.2,.35],additif:false,alpha:.7});
  return async()=>{A.c.alpha=0;await attendre(90);A.c.position.set(x0,y0);A.c.zIndex=y0;A.c.alpha=1;A.ressort.pousser(-1.5);};
 }
 A.penche.pousser(Math.sign(cx-x0)*6);
 let n=0;
 await animer(200,k=>{A.c.position.set(x0+(cx-x0)*k,y0+(cy-y0)*k);A.c.zIndex=A.c.y+1;if(++n%2===0)fantome(A);},{ease:ease.inCubic});
 return async()=>{
  A.penche.pousser(-Math.sign(cx-x0)*4);
  await animer(260,k=>{A.c.position.set(cx+(x0-cx)*k,cy+(y0-cy)*k-Math.sin(Math.PI*k)*30);A.c.zIndex=A.c.y;},{ease:ease.outQuad});
  A.c.zIndex=y0;A.ressort.pousser(-1.8);
 };
}
function toucher(C,A,perte,{lourd=false,palette}={}){
 const p=centre(C);
 eclair(C,lourd?1:.8);C.ressort.pousser(lourd?3.2:2.2);C.penche.pousser(Math.sign(C.x-A.x||1)*(lourd?5:3));
 explosion(p.x,p.y,palette,lourd?1.6:1);
 if(perte>0)nombreFlottant(C,'-'+nombre(perte),{couleur:lourd?0xffd85e:0xffffff,grand:lourd});
 secouer(lourd?9:3);
 jouer(lourd?'coupLourd':'coup');
}

/* ---------------- Bandeau d'ultime ---------------- */
async function bandeau(U,nom){
 const {W,H,C}=vue,pal=elementDe(U.u.hero).couleurs,ennemi=U.cote==='enemy',sens=ennemi?-1:1;
 jouer('ultime');
 const echelleAvant=horloge.echelle;horloge.echelle=.04;
 const fond=new PIXI.Graphics().rect(0,0,W,H).fill({color:0x0b0414,alpha:.62});fond.alpha=0;
 const lignes=new PIXI.Sprite(tex.vitesse);lignes.anchor.set(.5);lignes.position.set(W/2,H*.42);lignes.scale.set(Math.max(W,H)/300);lignes.tint=pal[1];lignes.blendMode='add';lignes.alpha=0;
 const bande=new PIXI.Graphics().poly([0,-H*.11,W,-H*.15,W,H*.11,0,H*.15]).fill({color:pal[2],alpha:.92}).stroke({width:3,color:0xffe6a6});bande.position.set(0,H*.42);bande.scale.x=0;
 const h=new PIXI.Sprite(U.s.texture);h.anchor.set(.5,.62);const k=Math.min(C.w*.92,H*.5)/h.texture.height;h.scale.set(k*(ennemi?-1:1),k);h.position.set(C.x+C.w*(ennemi?.72:.3),H*.42);
 const nomT=new PIXI.Text({text:U.u.hero.name,style:{fontFamily:'Lilita One',fontSize:Math.min(46,C.w*.11),fill:0xffe9a6,stroke:{color:0x3b1d46,width:7},dropShadow:{color:0,alpha:.6,distance:4,blur:3,angle:Math.PI/2}}});
 const compT=new PIXI.Text({text:nom,style:{fontFamily:'Nunito',fontWeight:'900',fontSize:Math.min(22,C.w*.055),fill:0xffffff,stroke:{color:0x3b1d46,width:5},letterSpacing:1}});
 const blocX=C.x+C.w*(ennemi?.08:.92);nomT.anchor.set(ennemi?0:1,1);compT.anchor.set(ennemi?0:1,0);nomT.position.set(blocX,H*.42+H*.06);compT.position.set(blocX,H*.42+H*.065);
 surCouche.addChild(fond,lignes,bande,h,nomT,compT);
 const glisse=(o,de,a,k)=>{o.x=de+(a-de)*k;};
 const hx=h.x;
 await animer(160,t=>{fond.alpha=t;lignes.alpha=t*.8;bande.scale.x=t;glisse(h,hx-sens*C.w,hx,ease.outBack(t));nomT.alpha=compT.alpha=t;},{reel:true});
 await animer(560,t=>{lignes.rotation+=.02;h.x=hx+sens*t*16;h.scale.y=k*(1+Math.sin(t*12)*.02);},{reel:true,ease:ease.lin});
 await animer(180,t=>{fond.alpha=1-t;lignes.alpha=.8*(1-t);bande.alpha=1-t;h.x=hx+sens*(16+t*C.w);nomT.alpha=compT.alpha=1-t;},{reel:true});
 surCouche.removeChildren().forEach(c=>c.destroy());
 horloge.echelle=echelleAvant;
}

/* ---------------- Phase 2 des colosses ---------------- */
async function phase2(U){
 if(!U)return;
 const {H,C}=vue;jouer('gong');jouer('explosion',{retard:.15});
 const avant=horloge.echelle;horloge.echelle=.15;
 const rouge=new PIXI.Graphics().rect(0,0,vue.W,H).fill(0xd9302a);rouge.alpha=0;rouge.blendMode='add';surCouche.addChild(rouge);
 U.lueurSol.tint=0xff3a2a;U.s.tint=0xffc8c0;U.ressort.pousser(3.4);secouer(14);ondeDeChoc(centre(U).x,centre(U).y);
 effets.emettre({x:centre(U).x,y:centre(U).y,n:60,texture:tex.etincelle,couleurs:[0xffffff,0xff7a3d,0xd9302a],vitesse:[200,520],vie:[.6,1.2],taille:[.3,.7],frottement:.93});
 const a=el('div',{class:'annonce rouge'},el('strong',{class:'titre-or'},'Phase 2 !'),el('small',{},U.u.hero.name+' entre en furie : attaque +25 %'));
 $('#ecran-combat').append(a);
 a.animate([{scale:2.4,opacity:0},{scale:.95,opacity:1,offset:.5},{scale:1,opacity:1}],{duration:420,easing:'cubic-bezier(.2,.8,.3,1)'});
 await animer(1400,k=>{rouge.alpha=Math.sin(Math.PI*Math.min(1,k*2))*.28;},{reel:true});
 await a.animate([{opacity:1},{opacity:0}],{duration:240,fill:'forwards'}).finished;a.remove();rouge.destroy();
 horloge.echelle=avant;
}

/* ---------------- Déroulé ---------------- */
function instantane(){const m=new Map();for(const u of b.units)m.set(u.key,{hp:u.hp,shield:u.shield,energy:u.energy,enraged:!!u.enraged});return m;}
function choisirCible(u,action){
 const t=regles.combat.targets(b,u,action);if(!t.length)return null;
 if(action==='attack')return t[0];
 const faible=[...t].sort((a,c)=>a.hp/a.maxHp-c.hp/c.maxHp||a.slot-c.slot)[0];
 return ['Gardien','Soigneur','Assassin'].includes(u.hero.role)?faible:t[0];
}
async function boucle(j){
 await intro();
 while(j===jeton&&b.status==='running'){
  while(pause&&j===jeton)await attendre(80,{reel:true});
  if(j!==jeton)return;
  let u=null,action=null,ultime=false;
  while(file.length&&!u){const k=file.shift(),v=b.units.find(x=>x.key===k);if(v&&v.hp>0&&v.energy>=100){u=v;ultime=true;}}
  if(u){u.readyAt=Math.min(u.readyAt,b.time-1e-6);action='skill';}
  else{u=regles.combat.nextActor(b);if(!u)break;if(u.side==='ally')action=auto&&u.energy>=100?'skill':'attack';}
  const avant=instantane(),acteur=u;
  if(u.side==='enemy'&&!ultime)regles.combat.step(b);
  else{const c=choisirCible(u,action);if(!c||!regles.combat.act(b,u.key,action,c.key))regles.combat.step(b);}
  const info=analyser(avant,acteur);
  for(const t of info.cibles)if(t.perte>0&&acteur.side==='ally')degats.set(acteur.key,(degats.get(acteur.key)||0)+t.perte);
  await jouerAction(info,ultime||action==='skill'&&acteur.side==='ally');
  for(const u of b.units)if(u.enraged&&!avant.get(u.key)?.enraged&&u.hp>0)await phase2(unites.get(u.key));
  majPortraits();
  await attendre(70);
 }
 if(j!==jeton)return;
 await conclure(j);
}
function analyser(avant,acteur){
 const kind=b.last?.kind||'hit',cibles=[];
 for(const u of b.units){
  const a=avant.get(u.key);if(!a)continue;
  const perte=Math.max(0,a.hp-u.hp)+Math.max(0,a.shield-u.shield),soin=Math.max(0,u.hp-a.hp),bouclier=Math.max(0,u.shield-a.shield),ko=a.hp>0&&u.hp===0;
  if(perte||soin||bouclier||ko||u.key===b.last?.target&&u.key!==acteur.key)cibles.push({U:unites.get(u.key),perte,soin,bouclier,ko});
 }
 return {A:unites.get(acteur.key),kind,cibles:cibles.filter(c=>c.U),montant:b.last?.amount||0};
}
async function jouerAction({A,kind,cibles},ultimeJoueur){
 if(!A)return;
 const pal=elementDe(A.u.hero).couleurs,role=A.u.hero.role,principale=cibles[0]?.U;
 const competence=kind!=='hit';
 if(competence&&(A.cote==='ally'||A.boss)){
  const nom=A.cote==='ally'&&herosParId(A.u.hero.id)?regles.heros.stats(A.u.hero.id,etat.profil).active[0]:MECANIQUES[A.u.hero.mechanic]||COMPETENCES[role]||'Compétence';
  await bandeau(A,nom);
 }else if(competence){A.ressort.pousser(2);nombreFlottant(A,'!',{couleur:0xffd85e,grand:true});await attendre(180);}
 if(kind==='heal'){
  A.ressort.pousser(1.6);eclair(A,.5);jouer('magie');
  for(const t of cibles.filter(c=>c.soin>0||c.U===principale)){
   const p=centre(t.U),colonne=new PIXI.Sprite(tex.faisceau);colonne.anchor.set(.5,1);colonne.blendMode='add';colonne.tint=0x8ff0a4;colonne.position.set(t.U.x,t.U.y+6);effets.addChild(colonne);
   animer(700,k=>{colonne.scale.set(1.4*(1-k*.3),(t.U.hauteur*1.6/512)*Math.min(1,k*4));colonne.alpha=1-k;},{ease:ease.outCubic}).then(()=>colonne.destroy());
   effets.emettre({x:p.x,y:t.U.y,n:16,texture:tex.point,couleurs:[0xb8ffc4,0xffffff,0x6fdc84],vitesse:[40,110],angle:[-2,-1.1],vie:[.6,1.1],taille:[.25,.5],gravite:-60,dispersion:t.U.hauteur*.25});
   t.U.ressort.pousser(-1.2);jouer('soin');
   if(t.soin>0)nombreFlottant(t.U,'+'+nombre(t.soin),{couleur:0x8ff0a4});
  }
  await attendre(420);return;
 }
 if(kind==='shield'){
  A.ressort.pousser(1.8);eclair(A,.6);
  for(const t of cibles.filter(c=>c.bouclier>0||c.U===principale)){
   dessinerBulle(t.U);t.U.bulle.alpha=1;t.U.bulle.scale.set(.2);animer(380,k=>t.U.bulle.scale.set(.2+.8*k),{ease:ease.outBack});
   explosion(centre(t.U).x,centre(t.U).y,[0xffffff,0xbfe8ff,0x5aa2e6],.8);jouer('bouclier');
   if(t.bouclier>0)nombreFlottant(t.U,'+'+nombre(t.bouclier),{couleur:0xa6dcff});
  }
  await attendre(420);return;
 }
 // Attaques : une ou plusieurs cibles.
 const touches=cibles.filter(c=>c.perte>0||c.ko||c.U===principale&&c.U.cote!==A.cote);
 if(!touches.length){await attendre(200);return;}
 const lourd=competence;
 if(touches.length>1){
  // Tempête : chaque cible reçoit sa salve.
  A.ressort.pousser(2);jouer('magie');
  await Promise.all(touches.map((t,i)=>attendre(i*70).then(()=>lancer(A,t.U,pal,{duree:280,taille:1.4,arc:60}))));
  for(const t of touches)toucher(t.U,A,t.perte,{lourd:true,palette:pal});
  ondeDeChoc(vue.C.x+vue.C.w/2,vue.H*.65);jouer('explosion');
  await finKo(touches);await attendre(260);return;
 }
 const t=touches[0];
 if(role==='Assassin'){
  const retour=await ruee(A,t.U,pal,{teleport:true});
  const coups=lourd?3:1;
  for(let i=0;i<coups;i++){entaille(t.U,pal,-.9+i*.9,lourd);jouer('whoosh');if(i<coups-1){eclair(t.U,.6);t.U.ressort.pousser(1.4);await attendre(110);}}
  toucher(t.U,A,t.perte,{lourd,palette:pal});if(lourd)ondeDeChoc(centre(t.U).x,centre(t.U).y);
  await attendre(160);await retour();
 }else if(CORPS.has(role)||!role){
  jouer('whoosh');
  const retour=await ruee(A,t.U,pal);
  entaille(t.U,pal,Math.sign(t.U.x-A.x||1)*-.6,lourd);
  toucher(t.U,A,t.perte,{lourd,palette:pal});if(lourd)ondeDeChoc(centre(t.U).x,centre(t.U).y);
  await attendre(120);await retour();
 }else{
  A.ressort.pousser(1.8);A.penche.pousser(Math.sign(t.U.x-A.x||1)*-3);
  const fleche=role==='Archer';jouer(fleche?'fleche':'magie');
  if(lourd&&!fleche){const p=centre(A);effets.emettre({x:p.x,y:p.y,n:24,texture:tex.point,couleurs:pal,vitesse:[20,60],vie:[.4,.7],taille:[.3,.6],dispersion:A.hauteur*.4,boucle:(q,k)=>{q.s.x+=(p.x-q.s.x)*.1;q.s.y+=(p.y-q.s.y)*.1;}});await attendre(260);}
  await lancer(A,t.U,pal,{duree:fleche?170:280,taille:lourd?2.2:1,fleche,arc:fleche?12:36});
  toucher(t.U,A,t.perte,{lourd,palette:pal});if(lourd){ondeDeChoc(centre(t.U).x,centre(t.U).y);jouer('explosion');}
 }
 await finKo(touches);
}
async function finKo(touches){
 for(const t of touches)if(t.ko&&!t.U.ko){
  const U=t.U;U.ko=true;U.barres.clear();jouer('ko');
  const p=centre(U);
  effets.emettre({x:p.x,y:U.y-U.hauteur*.2,n:18,texture:tex.fumee,couleurs:[0xffffff,0xe9e1f2],vitesse:[30,110],vie:[.5,.9],taille:[.25,.45],additif:false,alpha:.6,gravite:-40});
  const ame=new PIXI.Sprite(tex.lueur);ame.anchor.set(.5);ame.blendMode='add';ame.tint=0xd8c8ff;ame.scale.set(.5);ame.position.set(p.x,p.y);effets.addChild(ame);
  animer(1100,k=>{ame.y=p.y-k*120;ame.x=p.x+Math.sin(k*9)*10;ame.alpha=1-k;},{ease:ease.outQuad}).then(()=>ame.destroy());
  animer(420,k=>{U.corps.alpha=1-k*.7;U.c.scale.set(1+k*.25,1-k*.55);},{ease:ease.inCubic}).then(()=>animer(600,k=>{U.c.alpha=1-k;}));
 }
 await attendre(140);
}

async function intro(){
 const {H,C}=vue;
 for(const U of unites.values()){U.c.alpha=0;}
 const t=new PIXI.Text({text:'Combat !',style:{fontFamily:'Lilita One',fontSize:Math.min(72,C.w*.17),fill:0xffe08e,stroke:{color:0x3b1d46,width:9},dropShadow:{color:0,alpha:.6,distance:5,blur:3,angle:Math.PI/2}}});
 t.anchor.set(.5);t.position.set(C.x+C.w/2,H*.58);surCouche.addChild(t);
 let i=0;
 for(const U of unites.values()){
  const y=U.y,dy=U.cote==='ally'?140:-220,d=i++*60;
  animer(480,k=>{U.c.alpha=Math.min(1,k*3);U.c.y=y+dy*(1-k);},{ease:ease.outBack,delai:d}).then(()=>{U.ressort.pousser(-2.4);effets.emettre({x:U.x,y:U.y,n:8,texture:tex.fumee,couleurs:[0xffffff],vitesse:[40,90],angle:[Math.PI,Math.PI*2],vie:[.3,.5],taille:[.12,.22],additif:false,alpha:.5});});
 }
 jouer('gong');
 await animer(380,k=>{t.scale.set(2.6-1.6*ease.outBack(k));t.alpha=k;},{ease:ease.lin,reel:true});
 secouer(6);
 await attendre(650,{reel:true});
 await animer(260,k=>{t.alpha=1-k;t.scale.set(1+k*.3);},{reel:true});t.destroy();
}

/* ---------------- Interface ---------------- */
function dessinerInterface(){
 const ecran=$('#ecran-combat');ecran.hidden=false;
 const allies=b.units.filter(u=>u.side==='ally');
 ecran.replaceChildren(
  el('div',{class:'combat-haut'},
   el('button',{type:'button',class:'btn-rond','aria-label':'Pause',html:icone('pause'),onclick:()=>{jouer('tap');mettrePause(true);}}),
   el('div',{class:'nom-etape'},el('small',{},rencontre.sous),rencontre.titre),
   el('button',{type:'button',class:'btn-petit','data-auto':'','aria-pressed':auto?'true':'false',title:'Ultimes automatiques',onclick:e=>{auto=!auto;e.currentTarget.setAttribute('aria-pressed',auto);jouer('tap');majPortraits();}},'AUTO'),
   el('button',{type:'button',class:'btn-petit','data-vitesse':'',onclick:e=>{vitesse=vitesse===1?2:vitesse===2?3:1;horloge.echelle=vitesse;e.currentTarget.textContent='×'+vitesse;jouer('tap');}},'×'+vitesse)),
  ...(()=>{const boss=b.units.find(u=>u.side==='enemy'&&estBoss(u.hero));return boss?[el('div',{class:'barre-boss','data-boss':boss.key},el('div',{class:'nom'},el('b',{},boss.hero.name),el('span',{class:'phase'},boss.hero.mechanic?'Phase 1':'')),el('div',{class:'pv'},el('i',{class:'trainee'}),el('i',{class:'vie'}),el('span',{class:'pc'},'100 %')))]:[];})(),
  el('div',{class:'portraits'},...allies.map(u=>{
   const e2=ELEMENTS[u.hero.element]||ELEMENTS.Terre;
   return el('button',{type:'button',class:'portrait','data-unite':u.key,style:{'--el':e2.css},'aria-label':u.hero.name+' : ultime',onclick:()=>demanderUltime(u.key)},
    el('img',{src:IMAGES_HEROS(u.hero.id),alt:''}),el('span',{class:'pv'},el('i')),el('span',{class:'en'},el('i')));
  }))
 );
 majPortraits();
}
function majPortraits(){
 const bb=document.querySelector('#ecran-combat .barre-boss');
 if(bb){const u=b.units.find(x=>x.key===bb.dataset.boss);if(u){const pc=Math.max(0,u.hp/u.maxHp*100);bb.querySelector('.vie').style.width=pc+'%';bb.querySelector('.trainee').style.width=pc+'%';bb.querySelector('.pc').textContent=Math.ceil(pc)+' %';if(u.enraged){bb.classList.add('furie');bb.querySelector('.phase').textContent='Phase 2';}}}
 for(const n of document.querySelectorAll('#ecran-combat .portrait')){
  const u=b.units.find(x=>x.key===n.dataset.unite);if(!u)continue;
  n.querySelector('.pv i').style.width=(u.hp/u.maxHp*100)+'%';n.querySelector('.en i').style.width=u.energy+'%';
  n.classList.toggle('ko',u.hp<=0);n.classList.toggle('pret',u.hp>0&&u.energy>=100&&!auto&&b.status==='running');
  n.classList.toggle('en-file',file.includes(u.key));
 }
}
function demanderUltime(cle){
 const u=b.units.find(x=>x.key===cle);
 if(!u||u.hp<=0||b.status!=='running'||pause)return;
 if(u.energy<100){jouer('tap');const U=unites.get(cle);U?.ressort.pousser(1);return;}
 if(!file.includes(cle)){file.push(cle);const U=unites.get(cle);if(U){U.ressort.pousser(2.4);eclair(U,.7);}jouer('ouvrir');majPortraits();}
}
function mettrePause(oui){
 pause=oui;const ecran=$('#ecran-combat');ecran.querySelector('.combat-pause')?.remove();
 if(!oui){horloge.echelle=vitesse;return;}
 horloge.echelle=0;
 ecran.append(el('div',{class:'combat-pause'},el('div',{class:'panneau'},el('h3',{class:'titre-or'},'Pause'),
  el('button',{type:'button',class:'btn btn-or',onclick:()=>{jouer('tap');mettrePause(false);}},'Reprendre'),
  el('button',{type:'button',class:'btn btn-laque',onclick:()=>{jouer('tap');pause=false;rencontre.carte();}},'Abandonner'))));
}

/* ---------------- Conclusion ---------------- */
async function conclure(j){
 const victoire=b.status==='victory';
 horloge.echelle=.28;
 await attendre(950,{reel:true});
 if(j!==jeton)return;
 horloge.echelle=1;
 const r=rencontre.regler(etat.profil,b);
 // Comme dans l'interface classique : chaque victoire compte pour les missions du jour.
 if(r.ok&&victoire){missionRecord(r.next,'wins');if(rencontre.mission)missionRecord(r.next,rencontre.mission);}
 if(r.ok)enregistrer(r.next);else toast(r.error,{type:'erreur'});
 const {H,C}=vue;
 const rayons=new PIXI.Sprite(tex.rayons);rayons.anchor.set(.5);rayons.blendMode='add';rayons.tint=victoire?0xffc94a:0x8a77a8;rayons.position.set(C.x+C.w/2,H*.4);rayons.scale.set(0);rayons.alpha=.38;
 const lueur=new PIXI.Sprite(tex.lueur);lueur.anchor.set(.5);lueur.blendMode='add';lueur.tint=victoire?0xffd27a:0x6a5a8a;lueur.position.copyFrom(rayons.position);lueur.scale.set(0);lueur.alpha=.6;
 for(const U of unites.values())U.barres.visible=false;
 animer(300,k=>{textes.alpha=1-k;},{reel:true});
 const voile=new PIXI.Graphics().rect(0,0,vue.W,H).fill({color:0x0b0414,alpha:.55});voile.alpha=0;
 surCouche.addChild(voile,lueur,rayons);
 animer(500,k=>{voile.alpha=k;rayons.scale.set(k*Math.max(C.w,H*.6)/260);lueur.scale.set(k*C.w/50);},{ease:ease.outBack,reel:true});
 const tourne=()=>{if(!rayons.destroyed){rayons.rotation+=.004;requestAnimationFrame(tourne);}};tourne();
 if(victoire){
  jouer('victoire');
  for(const U of unites.values())if(U.cote==='ally'&&!U.ko){const sauter=()=>{if(U.c.destroyed)return;U.ressort.pousser(2);animer(420,k=>{U.c.y=U.y-Math.sin(Math.PI*k)*28;},{reel:true}).then(()=>setTimeout(sauter,hasard(200,900)));};setTimeout(sauter,hasard(0,400));}
  for(let i=0;i<6;i++)setTimeout(()=>effets.emettre({x:C.x+hasard(0,C.w),y:-10,n:14,texture:tex.petale,couleurs:[0xffffff,0xffd6ea,0xffe08a],vitesse:[60,180],angle:[1,2.1],vie:[2,3.5],taille:[.5,1],gravite:60,frottement:.99,additif:false,retrecir:false,rotation:[-6,6]}),i*180);
 }else jouer('defaite');
 afficherResultat(victoire,r);
}
function afficherResultat(victoire,r){
 const ecran=$('#ecran-combat');for(const sel of ['.portraits','.combat-haut','.barre-boss'])ecran.querySelector(sel)?.remove();
 const mvpCle=[...degats.entries()].sort((a,c)=>c[1]-a[1])[0]?.[0],mvp=b.units.find(u=>u.key===mvpCle);
 const suivante=victoire?rencontre.suivante():null,peutSuivre=!!suivante;
 const item=r.itemId&&regles.equipement.catalog?.find?.(x=>x.id===r.itemId)||(r.itemId?equipmentCatalog().find(x=>x.id===r.itemId):null);
 const etoiles=el('div',{class:'etoiles-res'},...[0,1,2].map(i=>el('span',{class:i<(r.stars||0)?'':'vide'},'★')));
 const butin=victoire?el('div',{class:'butin'},
  el('span',{class:'objet',html:icone('piece')+`+${nombre(r.coins)}<small>Pièces</small>`}),
  r.gems?el('span',{class:'objet',html:icone('cristal')+`+${r.gems}<small>Cristaux</small>`}):null,
  item?el('span',{class:'objet'},el('img',{src:'assets/equipment/'+item.id+'.webp',alt:''}),'×1',el('small',{},item.name)):null):null;
 const panneau=el('div',{class:'resultat'+(victoire?'':' defaite')},
  el('strong',{class:'titre-or'},victoire?'Victoire !':'Défaite'),
  victoire?etoiles:null,
  victoire&&mvp?el('p',{class:'mvp'},'Héros du combat : ',el('b',{},mvp.hero.name),' · '+nombre(degats.get(mvpCle))+' dégâts'):null,
  butin,
  victoire?null:el('p',{class:'conseil'},'Monte le niveau de tes héros ou invoque de nouveaux alliés, puis retente ta chance !'),
  el('div',{class:'ligne-actions'},
   el('button',{type:'button',class:'btn btn-laque',onclick:()=>{jouer('tap');rencontre.carte(suivante);}},'Carte'),
   victoire?null:el('button',{type:'button',class:'btn btn-laque',onclick:()=>{jouer('tap');allerA('heros');}},'Héros'),
   el('button',{type:'button',class:'btn btn-or','data-action':peutSuivre?'suivant':'rejouer',onclick:()=>{jouer('ouvrir');allerA('combat',suivante||params0);}},peutSuivre?'Suivant':'Réessayer'))
 );
 ecran.append(panneau);
 const titre=panneau.querySelector('.titre-or');
 titre.animate([{scale:3,opacity:0},{scale:.9,opacity:1,offset:.7},{scale:1,opacity:1}],{duration:520,easing:'cubic-bezier(.2,.8,.3,1)'});
 [...etoiles.children].forEach((s,i)=>{s.animate([{scale:0,rotate:'-120deg',opacity:0},{scale:1.6,rotate:'15deg',opacity:1,offset:.6},{scale:1,rotate:'0deg',opacity:1}],{duration:440,delay:520+i*230,fill:'backwards',easing:'ease-out'});if(i<(r.stars||0))setTimeout(()=>{jouer('etoile',{i});secouer(5);},520+i*230+260);});
 for(const [i,n] of [...panneau.querySelectorAll('.mvp,.butin .objet,.conseil,.ligne-actions')].entries())n.animate([{opacity:0,translate:'0 18px'},{opacity:1,translate:'0 0'}],{duration:360,delay:1100+i*110,fill:'backwards',easing:'cubic-bezier(.2,.9,.3,1.3)'});
}
