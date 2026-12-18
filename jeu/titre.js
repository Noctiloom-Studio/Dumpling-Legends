// Écran titre : décor baigné de rayons, logo qui tombe et brille, héros qui sautillent, pétales et lanternes.
import {PIXI,FILTRES,app,couches,vue,surRedim,couvrir,texture,tex,Particules,animer,attendre,ease,Ressort,hasard,chaqueImage,declarerScene,allerA,$,el,IMAGES_HEROS} from './noyau.js';
import {initialiserAudio,jouerMusique,jouer} from './audio.js';
import {icone} from './icones.js';
import {ouvrirReglages} from './reglages.js';

const ALIGNEMENT=[
 {id:'sakura',x:-.3,y:-.085,k:.78},{id:'haku',x:.3,y:-.085,k:.78},
 {id:'tsuki',x:-.3,y:0,k:.95},{id:'akari',x:.3,y:0,k:.95},{id:'bao',x:0,y:.02,k:1.18}
];
let racine,fond,rayons,logo,brillance,heros=[],petalesAvant,petalesArriere,lanternes,eclat,desabonner=[],lance=false;

function vignette(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),r=g.createRadialGradient(128,110,40,128,128,190);r.addColorStop(0,'rgba(10,4,20,0)');r.addColorStop(1,'rgba(10,4,20,.82)');g.fillStyle=r;g.fillRect(0,0,256,256);return PIXI.Texture.from(c);}

declarerScene('titre',{
 async entrer(){
  lance=false;
  racine=new PIXI.Container();couches.scene.addChild(racine);
  fond=new PIXI.Sprite(texture('assets/ui/title-background.webp'));
  if(FILTRES.GodrayFilter){rayons=new FILTRES.GodrayFilter({angle:24,gain:.48,lacunarity:2.6,alpha:.62,parallel:true,time:0});rayons.resolution=.5;fond.filters=[rayons];}
  lanternes=new Particules();petalesArriere=new Particules();petalesAvant=new Particules();
  const voile=new PIXI.Sprite(vignette());voile.label='vignette';
  const groupe=new PIXI.Container();
  heros=ALIGNEMENT.map(a=>{
   const c=new PIXI.Container(),ombre=new PIXI.Sprite(tex.ombre),s=new PIXI.Sprite(texture(IMAGES_HEROS(a.id)));
   ombre.anchor.set(.5);s.anchor.set(.5,.94);c.addChild(ombre,s);groupe.addChild(c);
   return {...a,c,s,ombre,ressort:new Ressort(220,9),saut:0,prochain:hasard(.6,2.5),phase:Math.random()*6};
  });
  logo=new PIXI.Container();
  const image=new PIXI.Sprite(texture('assets/ui/title-logo.webp'));image.anchor.set(.5);
  const masque=new PIXI.Sprite(image.texture);masque.anchor.set(.5);
  brillance=new PIXI.Sprite(tex.trainee);brillance.anchor.set(.5);brillance.blendMode='add';brillance.alpha=.85;brillance.rotation=-1.1;brillance.scale.set(1.2,6);
  const reflets=new PIXI.Container();reflets.addChild(brillance);reflets.mask=masque;
  logo.addChild(image,masque,reflets);
  eclat=new PIXI.Sprite(tex.lueur);eclat.anchor.set(.5);eclat.blendMode='add';eclat.alpha=0;
  racine.addChild(fond,lanternes,petalesArriere,voile,groupe,logo,petalesAvant,eclat);

  desabonner.push(surRedim(({W,H,C})=>{
   fond.base=couvrir(fond,W,H);
   voile.width=W;voile.height=H;
   const base=C.x+C.w/2,sol=H*.8,taille=Math.min(C.w*.4,H*.22);
   groupe.position.set(base,sol);
   for(const h of heros){h.c.position.set(h.x*C.w,h.y*H);const k=taille*h.k/h.s.texture.height;h.s.scale.set(k);h.base=k;h.ombre.scale.set(k*1.6,k*1.6);h.c.zIndex=h.y;}
   groupe.sortableChildren=true;
   const l=Math.min(C.w*.8,540);image.scale.set(l/image.texture.width);masque.scale.copyFrom(image.scale);
   logo.position.set(base,logo.cible=H*.21);eclat.position.set(base,H*.21);eclat.scale.set(l/60);
  }));
  // Entrée : le logo tombe et rebondit, les héros surgissent.
  logo.y=-300;logo.alpha=0;
  animer(1100,t=>{if(logo.destroyed)return;logo.y=-300+(logo.cible+300)*t;logo.alpha=Math.min(1,t*3);},{ease:ease.outBounce,reel:true});
  heros.forEach((h,i)=>{h.c.alpha=0;animer(520,t=>{if(h.c.destroyed)return;h.c.alpha=t;h.c.pivot.y=-60*(1-t);},{ease:ease.outBack,delai:350+i*110,reel:true}).then(()=>{if(!h.c.destroyed)h.ressort.pousser(-1.4);});});

  let temps=0,prochainPetale=0,prochaineLanterne=0,prochainReflet=1.6;
  desabonner.push(chaqueImage((dt)=>{
   temps+=dt;
   if(rayons)rayons.time+=dt*.22;
   fond.scale.set(fond.base*(1.03+Math.sin(temps*.15)*.03));
   logo.rotation=Math.sin(temps*1.1)*.012;logo.pivot.y=Math.sin(temps*1.6)*4;
   prochainReflet-=dt;if(prochainReflet<=0){prochainReflet=3.4;const l=image.width;animer(900,t=>{if(brillance.destroyed)return;brillance.x=-l*.7+l*1.4*t;},{ease:ease.inOutCubic,reel:true});}
   for(const h of heros){
    h.prochain-=dt;
    if(h.prochain<=0&&!h.saut){h.saut=.001;h.prochain=hasard(1.6,4.2);h.ressort.pousser(1.6);}
    if(h.saut){h.saut+=dt;const k=h.saut/.5;if(k>=1){h.saut=0;h.ressort.pousser(-2.6);h.s.y=0;}else h.s.y=-Math.sin(Math.PI*k)*h.base*h.s.texture.height*.16;}
    const r=h.ressort.maj(dt),respire=Math.sin(temps*2.4+h.phase)*.018;
    h.s.scale.set(h.base*(1-r*.12-respire*.6),h.base*(1+r*.12+respire));
    h.ombre.alpha=.85+h.s.y/(h.base*h.s.texture.height)*1.2;
   }
   const {W,H}=vue;
   prochainPetale-=dt;if(prochainPetale<=0){prochainPetale=.09;
    const devant=Math.random()<.25;(devant?petalesAvant:petalesArriere).emettre({x:hasard(-40,W),y:-20,n:1,texture:tex.petale,couleurs:[0xffffff,0xffe0ef,0xffc2de],vitesse:[40,90],angle:[.9,1.4],vie:[H/70,H/45],taille:devant?[.9,1.3]:[.35,.7],gravite:0,frottement:1,additif:false,fondu:true,retrecir:false,rotation:[-2,2],alpha:devant?.9:.8,
     boucle:(p,k,d)=>{p.vx=55+Math.sin(p.t*1.7+p.k*9)*45;p.s.scale.y=p.k*Math.abs(Math.sin(p.t*3+p.k*5));}});}
   prochaineLanterne-=dt;if(prochaineLanterne<=0){prochaineLanterne=hasard(.5,1.1);
    lanternes.emettre({x:hasard(0,W),y:H*hasard(.55,.8),n:1,texture:tex.lueur,couleurs:[0xffb347,0xff9a3d,0xffd27a],vitesse:[18,34],angle:[-1.75,-1.4],vie:[6,10],taille:[.12,.22],frottement:1,retrecir:false,alpha:.8,boucle:(p)=>{p.vx=Math.sin(p.t*.9+p.k*20)*10;}});}
   lanternes.maj(dt);petalesArriere.maj(dt);petalesAvant.maj(dt);
  }));

  const ecran=$('#ecran-titre');ecran.hidden=false;
  ecran.replaceChildren(
   el('div',{class:'titre-coin'},
    el('button',{class:'btn-rond',type:'button','aria-label':'Réglages',html:icone('reglages'),onclick:e=>{e.stopPropagation();ouvrirReglages();}})),
   el('p',{class:'appel contour'},'Touche pour commencer'),
   el('p',{class:'mentions'},'Noctiloom Studio')
  );
  ecran.onclick=()=>commencer();
  ecran.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')commencer();};
  ecran.tabIndex=0;ecran.setAttribute('role','button');ecran.setAttribute('aria-label','Commencer à jouer');
 },
 async sortir(){
  for(const d of desabonner)d();desabonner=[];
  $('#ecran-titre').hidden=true;
  racine.destroy({children:true});
 }
});

async function commencer(){
 if(lance)return;lance=true;
 initialiserAudio();jouer('gong');jouerMusique('village');
 const {H}=vue;
 eclat.alpha=1;animer(700,t=>{eclat.alpha=1-t;eclat.scale.set(eclat.scale.x*(1+.02));},{reel:true});
 animer(260,t=>{logo.scale.set(1+.12*Math.sin(Math.PI*t));},{reel:true});
 for(const h of heros){h.ressort.pousser(2.2);h.saut=.001;}
 petalesAvant.emettre({x:vue.C.x+vue.C.w/2,y:H*.2,n:40,texture:tex.etincelle,couleurs:[0xfff3b0,0xffd27a,0xffffff],vitesse:[150,420],vie:[.5,1],taille:[.25,.6],frottement:.95});
 await attendre(650,{reel:true});
 allerA('village');
}
