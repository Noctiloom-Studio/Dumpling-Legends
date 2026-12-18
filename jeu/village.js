// Village : panorama à parcourir du doigt, enseignes sur les bâtiments, équipe qui se promène sur la place.
import {PIXI,app,couches,vue,surRedim,texture,tex,Particules,animer,ease,Ressort,hasard,choisir,chaqueImage,declarerScene,allerA,$,el,nombre,compter,toast,etat,regles,enregistrer,jourLocal,herosParId,IMAGES_HEROS,ecouter} from './noyau.js';
import {jouer,jouerMusique} from './audio.js';
import {icone} from './icones.js';
import {ouvrirReglages} from './reglages.js';
import {barreHaut,navBas,majBarreHaut,cadeauDisponible,volerVers,nombreMissionsPretes,forgePossible} from './hud.js';
import {boutonCoffre} from './coffre.js';

const IMG={l:1672,h:941};
const ENSEIGNES=[
 {id:'aventure',x:935,y:150,texte:'Aventure',icone:'aventure',action:()=>allerA('campagne')},
 {id:'invocation',x:975,y:415,texte:'Sanctuaire',icone:'invocation',action:()=>allerA('invocation')},
 {id:'heros',x:330,y:350,texte:'Héros',icone:'heros',action:()=>allerA('heros')},
 {id:'equipe',x:705,y:545,texte:'Équipe',icone:'equipe',action:()=>allerA('heros',{onglet:'equipe'})},
 {id:'cadeau',x:1590,y:545,texte:'Panier du jour',icone:'cadeau',action:()=>recupererCadeau()},
 {id:'donjons',x:400,y:665,texte:'Donjons',icone:'donjon',action:()=>allerA('donjons')},
 {id:'raids',x:1290,y:150,texte:'Raids',icone:'raid',action:()=>allerA('raids')},
 {id:'forge',x:190,y:520,texte:'Forge',icone:'epee',action:()=>allerA('sac')},
 {id:'missions',x:1235,y:470,texte:'Missions',icone:'missions',action:()=>allerA('missions')}
];
const LANTERNES=[[190,300,1.2],[335,255,1],[1410,500,1.2],[1478,625,.9],[598,790,1],[1228,795,1],[888,628,.7],[1100,628,.7],[452,500,.6],[322,485,.6],[615,590,.5],[1255,580,.5]];
const REPLIQUES={Gardien:['Je vous protégerai !','Derrière mon bouclier !'],Soigneur:['Un petit soin ?','Tout le monde va bien ?'],Assassin:['…Silence.','Je suis déjà derrière toi.'],Archer:['En plein dans le mille !','Une flèche, une victoire !'],Mage:['Flammes et vapeur !','Ma magie est prête !'],Combattant:['À l’aventure !','On y va ?']};
const PLACE={x0:650,x1:1180,y0:705,y1:885};

let racine,monde,fond,lueurs=[],promeneurs=[],lucioles,petales,vapeur,desabonner=[],echelle=1,glisse=null,inertie=0,enseignes=[];

declarerScene('village',{
 async entrer(){
  jouerMusique('village');
  racine=new PIXI.Container();couches.scene.addChild(racine);
  monde=new PIXI.Container();monde.sortableChildren=true;
  fond=new PIXI.Sprite(texture('assets/ui/village-hd.webp'));fond.zIndex=-10;
  lucioles=new Particules();lucioles.zIndex=2000;vapeur=new Particules();vapeur.zIndex=-5;
  monde.addChild(fond,vapeur,lucioles);
  lueurs=LANTERNES.map(([x,y,k])=>{const s=new PIXI.Sprite(tex.lueur);s.anchor.set(.5);s.blendMode='add';s.tint=0xffb347;s.position.set(x,y);s.scale.set(k*1.1);s.zIndex=-4;s.phase=Math.random()*9;monde.addChild(s);return s;});
  petales=new Particules();
  racine.addChild(monde,petales);
  creerPromeneurs();

  const ecran=$('#ecran-village');ecran.hidden=false;
  enseignes=ENSEIGNES.map(e=>{
   const b=el('button',{type:'button',class:'enseigne'+(e.bientot?' bientot':''),'data-enseigne':e.id,onclick:()=>{jouer('tap');if(e.bientot){toast(e.texte+' : bientôt dans le nouveau village. Disponible dès maintenant dans l’interface classique (Réglages).');return;}e.action();}},
    el('span',{class:'plaque',html:icone(e.icone)+'<span>'+e.texte+'</span>'}),el('span',{class:'pied'}));
   b.style.animationDelay=(-Math.random()*3)+'s';
   return {...e,b};
  });
  ecran.replaceChildren(...enseignes.map(e=>e.b),
   barreHaut(),
   el('div',{class:'cote'},
    el('button',{type:'button',class:'btn-rond','data-action':'cadeau','aria-label':'Cadeau du jour',html:icone('cadeau')+'<span>Cadeau</span>',onclick:()=>{jouer('tap');recupererCadeau();}}),
    el('button',{type:'button',class:'btn-rond','data-action':'missions','aria-label':'Missions',html:icone('missions')+'<span>Missions</span>',onclick:()=>{jouer('tap');allerA('missions');}}),
    el('button',{type:'button',class:'btn-rond','aria-label':'Réglages',html:icone('reglages')+'<span>Réglages</span>',onclick:()=>{jouer('tap');ouvrirReglages();}})),
   boutonCoffre(),
   navBas('village'),
   ...[guide()].filter(Boolean)
  );
  majPastilles();
  desabonner.push(ecouter('profil',()=>{majBarreHaut();majPastilles();}));
  desabonner.push(surRedim(placer));
  brancherGlisse();
  let temps=0,prochainPetale=0;
  desabonner.push(chaqueImage(dt=>{
   temps+=dt;
   if(!glisse&&Math.abs(inertie)>2){monde.x=borner(monde.x+inertie*dt);inertie*=Math.pow(.04,dt);}
   for(const s of lueurs)s.alpha=.42+Math.sin(temps*2.1+s.phase)*.12+Math.sin(temps*7.3+s.phase*2)*.05;
   for(const p of promeneurs)marcher(p,dt,temps);
   if(Math.random()<dt*5)lucioles.emettre({x:hasard(150,1550),y:hasard(380,880),n:1,texture:tex.point,couleurs:[0xfff3a0,0xd8ff8a,0xffe08a],vitesse:[5,18],vie:[2.5,5],taille:[.25,.45],frottement:1,retrecir:false,boucle:(p,k,d)=>{p.vx+=Math.sin(p.t*2+p.k*40)*20*d;p.vy+=Math.cos(p.t*1.6+p.k*30)*20*d;p.s.alpha=Math.sin(Math.PI*k)*(.6+.4*Math.sin(p.t*9));}});
   if(Math.random()<dt*3)vapeur.emettre({x:hasard(1565,1615),y:590,n:1,texture:tex.fumee,couleurs:[0xffffff],vitesse:[18,30],angle:[-1.8,-1.35],vie:[1.6,2.6],taille:[.25,.4],frottement:1,additif:false,retrecir:false,alpha:.32,boucle:(p,k)=>{p.s.scale.set(p.k*(1+k*1.4));}});
   prochainPetale-=dt;if(prochainPetale<=0){prochainPetale=.22;const {W,H}=vue;petales.emettre({x:hasard(-60,W*.7),y:-20,n:1,texture:tex.petale,couleurs:[0xffffff,0xffd6ea],vitesse:[40,80],angle:[.9,1.3],vie:[H/60,H/40],taille:[.4,.9],frottement:1,additif:false,retrecir:false,alpha:.85,boucle:(p)=>{p.vx=50+Math.sin(p.t*1.5+p.k*9)*40+inertie*.15;p.s.scale.y=p.k*Math.abs(Math.sin(p.t*3+p.k*5));}});}
   lucioles.maj(dt);vapeur.maj(dt);petales.maj(dt);
   placerEnseignes();
  }));
 },
 async sortir(){
  for(const d of desabonner)d();desabonner=[];
  app.stage.eventMode='passive';app.stage.removeAllListeners();
  $('#ecran-village').hidden=true;
  racine.destroy({children:true});promeneurs=[];
 }
});

function placer({W,H}){
 echelle=Math.max(H/IMG.h,W/IMG.l);
 monde.scale.set(echelle);
 monde.y=H-IMG.h*echelle;
 if(monde.dejaPlace)monde.x=borner(monde.x);else{monde.x=borner(vue.C.x+vue.C.w/2-850*echelle);monde.dejaPlace=true;}
 app.stage.hitArea=app.screen;
}
const borner=x=>Math.min(0,Math.max(vue.W-IMG.l*echelle,x));

function brancherGlisse(){
 app.stage.eventMode='static';app.stage.hitArea=app.screen;
 app.stage.on('pointerdown',e=>{glisse={x0:e.global.x,mx:monde.x,dernier:e.global.x,t:performance.now(),bouge:false};inertie=0;});
 app.stage.on('globalpointermove',e=>{if(!glisse)return;const dx=e.global.x-glisse.x0;if(Math.abs(dx)>6)glisse.bouge=true;monde.x=borner(glisse.mx+dx);const t=performance.now();inertie=(e.global.x-glisse.dernier)/Math.max(.008,(t-glisse.t)/1000);glisse.dernier=e.global.x;glisse.t=t;});
 const lacher=()=>{if(glisse&&performance.now()-glisse.t>90)inertie=0;glisse=null;};
 app.stage.on('pointerup',lacher);app.stage.on('pointerupoutside',lacher);
}

function placerEnseignes(){
 const {C}=vue;
 for(const e of enseignes){
  const x=monde.x+e.x*echelle-C.x,y=monde.y+e.y*echelle;
  const visible=x>-60&&x<C.w+60;
  e.b.style.left=x+'px';e.b.style.top=y+'px';e.b.style.visibility=visible?'visible':'hidden';
 }
}

function creerPromeneurs(){
 const p=etat.profil,ids=(p.team.length?p.team:Object.keys(p.owned)).slice(0,5);
 promeneurs=ids.map((id,i)=>{
  const h=herosParId(id);if(!h)return null;
  const c=new PIXI.Container(),ombre=new PIXI.Sprite(tex.ombre),s=new PIXI.Sprite(texture(IMAGES_HEROS(id)));
  ombre.anchor.set(.5);s.anchor.set(.5,.92);c.addChild(ombre,s);
  c.eventMode='static';c.cursor='pointer';c.hitArea=new PIXI.Rectangle(-50,-110,100,115);
  const pr={h,c,s,ombre,x:hasard(PLACE.x0,PLACE.x1),y:hasard(PLACE.y0,PLACE.y1),cible:null,attente:hasard(0,2),phase:0,dir:1,ressort:new Ressort(240,10),saut:0,bulle:null};
  c.on('pointertap',()=>{if(glisse?.bouge)return;parler(pr);});
  monde.addChild(c);return pr;
 }).filter(Boolean);
}
function marcher(p,dt,temps){
 if(p.attente>0){p.attente-=dt;if(p.attente<=0)p.cible={x:hasard(PLACE.x0,PLACE.x1),y:hasard(PLACE.y0,PLACE.y1)};}
 let hop=0;
 if(p.cible){
  const dx=p.cible.x-p.x,dy=p.cible.y-p.y,d=Math.hypot(dx,dy),v=58*dt;
  if(d<v){p.x=p.cible.x;p.y=p.cible.y;p.cible=null;p.attente=hasard(1.2,4);p.ressort.pousser(-1.2);}
  else{p.x+=dx/d*v;p.y+=dy/d*v;p.dir=dx<0?-1:1;const avant=p.phase;p.phase+=dt*7.5;hop=Math.abs(Math.sin(p.phase));if(Math.floor(avant/Math.PI)!==Math.floor(p.phase/Math.PI))p.ressort.pousser(-1.4);}
 }
 if(p.saut){p.saut+=dt;const k=p.saut/.45;if(k>=1){p.saut=0;p.ressort.pousser(-2.4);}else hop=Math.sin(Math.PI*k)*2.4;}
 const prof=.82+(p.y-PLACE.y0)/(PLACE.y1-PLACE.y0)*.3,base=96*prof/p.s.texture.height;
 const r=p.ressort.maj(dt),respire=Math.sin(temps*2.6+p.x)*.02;
 p.c.position.set(p.x,p.y);p.c.zIndex=p.y;
 p.s.y=-hop*14;
 p.s.scale.set(base*p.dir*(1-r*.14-respire*.5),base*(1+r*.14+respire));
 p.ombre.scale.set(base*1.5*(1-hop*.15));p.ombre.alpha=.8-hop*.25;
 if(p.bulle)p.bulle.position.set(0,-96*prof-14+p.s.y);
}
function parler(p){
 jouer('tap');p.saut=.001;p.ressort.pousser(2);
 p.bulle?.destroy();
 const texte=new PIXI.Text({text:choisir(REPLIQUES[p.h.role]||['Bonjour !']),style:{fontFamily:'Lilita One',fontSize:15,fill:0x41191f}});
 texte.anchor.set(.5);
 const fond=new PIXI.Graphics().roundRect(-texte.width/2-10,-texte.height/2-6,texte.width+20,texte.height+12,10).fill(0xfff1d6).stroke({width:2,color:0x3b1d46}).poly([-6,texte.height/2+5,6,texte.height/2+5,0,texte.height/2+13]).fill(0xfff1d6);
 const bulle=new PIXI.Container();bulle.addChild(fond,texte);bulle.scale.set(0);p.c.addChild(bulle);p.bulle=bulle;
 animer(260,t=>bulle.scale.set(t),{ease:ease.outBack,reel:true});
 setTimeout(()=>{if(p.bulle!==bulle)return;animer(200,t=>bulle.scale.set(1-t),{reel:true}).then(()=>{bulle.destroy();if(p.bulle===bulle)p.bulle=null;});},2200);
}

function guide(){
 if(Object.keys(etat.profil.owned).length)return null;
 return el('div',{class:'guide panneau'},el('img',{src:IMAGES_HEROS('bao'),alt:''}),el('p',{},el('b',{},'Bienvenue, invocateur ! '),'Le sanctuaire t’attend : invoque tes premiers héros avec tes 300 cristaux.'),
  el('button',{type:'button',class:'btn btn-or',onclick:()=>{jouer('tap');allerA('invocation');}},'Y aller'));
}
function majPastilles(){
 const dispo=cadeauDisponible();
 for(const sel of ['[data-action=cadeau]','[data-enseigne=cadeau] .plaque']){const n=$('#ecran-village '+sel);if(!n)continue;const p=n.querySelector(':scope>.pastille');if(dispo&&!p)n.append(el('i',{class:'pastille','aria-hidden':'true'}));else if(!dispo&&p)p.remove();}
 const inv=$('#ecran-village [data-enseigne=invocation] .plaque');
 if(inv){const assez=etat.profil.gems>=regles.invocation.cost*10,p=inv.querySelector(':scope>.pastille');if(assez&&!p)inv.append(el('i',{class:'pastille','aria-hidden':'true'}));else if(!assez&&p)p.remove();}
 const pretes=nombreMissionsPretes()>0;
 for(const sel of ['[data-action=missions]','[data-enseigne=missions] .plaque']){const n=$('#ecran-village '+sel);if(!n)continue;const p=n.querySelector(':scope>.pastille');if(pretes&&!p)n.append(el('i',{class:'pastille','aria-hidden':'true'}));else if(!pretes&&p)p.remove();}
 const fo=$('#ecran-village [data-enseigne=forge] .plaque');if(fo){const ok=forgePossible(),p=fo.querySelector(':scope>.pastille');if(ok&&!p)fo.append(el('i',{class:'pastille','aria-hidden':'true'}));else if(!ok&&p)p.remove();}
}
function recupererCadeau(){
 const r=regles.invocation.claim(etat.profil,jourLocal());
 if(!r.ok){toast('Le panier du jour est vide. Reviens demain !');return;}
 const source=$('#ecran-village [data-enseigne=cadeau]')||$('#ecran-village [data-action=cadeau]');
 enregistrer(r.next);jouer('niveau');
 volerVers(source,'cristal',8);
 toast('+300 cristaux : le panier du jour était bien garni !');
}
