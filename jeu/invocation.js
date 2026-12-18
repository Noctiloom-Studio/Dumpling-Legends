// Sanctuaire : cercle de runes, faisceau dont la couleur annonce la rareté, révélation des héros.
import {PIXI,FILTRES,couches,vue,surRedim,couvrir,texture,tex,Particules,animer,attendre,ease,Ressort,hasard,chaqueImage,declarerScene,allerA,$,el,nombre,toast,etat,regles,enregistrer,jourLocal,herosParId,IMAGES_HEROS,RARETES,elementDe,ecouter} from './noyau.js';
import {jouer,jouerMusique} from './audio.js';
import {icone} from './icones.js';
import {majBarreHaut,cadeauDisponible,volerVers} from './hud.js';

const IMG={l:1448,h:1086,cx:724,cy:752,rx:360,ry:80};
let racine,monde,fond,rayonsDieu,runes,runes2,halo,motes,eclats,flash,vedettes=[],scene,desabonner=[],echelle=1,enCours=null,passer=false,onde=null;

declarerScene('invocation',{
 async entrer(){
  jouerMusique('invocation');
  racine=new PIXI.Container();couches.scene.addChild(racine);
  monde=new PIXI.Container();
  fond=new PIXI.Sprite(texture('assets/ui/summon-sanctuary-hd.webp'));
  if(FILTRES.GodrayFilter){rayonsDieu=new FILTRES.GodrayFilter({angle:-20,gain:.42,lacunarity:2.4,alpha:.45,parallel:true,time:0});}
  if(FILTRES.ShockwaveFilter){onde=new FILTRES.ShockwaveFilter({center:{x:0,y:0},amplitude:30,wavelength:160,speed:900,brightness:1.15,radius:-1,time:10});}
  if(rayonsDieu)rayonsDieu.resolution=.5;
  monde.filters=rayonsDieu?[rayonsDieu]:null;
  const cercle=new PIXI.Container();cercle.position.set(IMG.cx,IMG.cy);
  runes=new PIXI.Sprite(tex.runes);runes.anchor.set(.5);runes.blendMode='add';runes.tint=0xffcf6a;runes.alpha=.55;
  runes2=new PIXI.Sprite(tex.runes);runes2.anchor.set(.5);runes2.blendMode='add';runes2.tint=0xc07aff;runes2.alpha=.35;runes2.scale.set(.62);
  const plateau=new PIXI.Container();plateau.scale.set(IMG.rx*2/512,IMG.ry*2/512*1.05);plateau.addChild(runes,runes2);
  halo=new PIXI.Sprite(tex.lueur);halo.anchor.set(.5);halo.blendMode='add';halo.tint=0xffb347;halo.scale.set(5,1.6);halo.alpha=.5;
  cercle.addChild(halo,plateau);
  motes=new Particules();eclats=new Particules();
  monde.addChild(fond,cercle,motes);
  vedettes=['akari','tsuki'].map((id,i)=>{const c=new PIXI.Container(),g=new PIXI.Sprite(tex.lueur),s=new PIXI.Sprite(texture(IMAGES_HEROS(id)));g.anchor.set(.5);g.blendMode='add';g.tint=0xffc94a;g.alpha=.45;s.anchor.set(.5);c.addChild(g,s);c.phase=i*2;racine.addChild(c);return {c,g,s,i};});
  scene=new PIXI.Container();
  flash=new PIXI.Graphics();flash.alpha=0;
  racine.addChildAt(monde,0);racine.addChild(scene,eclats,flash);

  const ecran=$('#ecran-invocation');ecran.hidden=false;
  dessinerInterface();
  desabonner.push(ecouter('profil',()=>{majBarreHaut();majBoutons();}));
  desabonner.push(surRedim(({W,H,C})=>{
   echelle=Math.max(H/IMG.h,W/IMG.l);monde.scale.set(echelle);
   monde.position.set(C.x+C.w/2-IMG.cx*echelle,H-IMG.h*echelle);monde.base={x:monde.x,y:monde.y};
   const k=Math.min(C.w*.36,H*.2);
   for(const v of vedettes){v.c.position.set(C.x+C.w*(v.i?.82:.18),H*.42);v.s.scale.set(k/512);v.g.scale.set(k/60);}
   flash.clear().rect(0,0,W,H).fill(0xffffff);
   scene.position.set(C.x+C.w/2,H*.46);
  }));
  let temps=0;
  desabonner.push(chaqueImage(dt=>{
   temps+=dt;
   if(rayonsDieu)rayonsDieu.time+=dt*.25;
   if(onde){if(onde.time<1.4){onde.time+=dt;if(!monde.filters?.includes(onde))monde.filters=[rayonsDieu,onde].filter(Boolean);}else if(monde.filters?.includes(onde))monde.filters=rayonsDieu?[rayonsDieu]:null;}
   const vitesse=enCours?.vitesse||1;
   runes.rotation+=dt*.12*vitesse;runes2.rotation-=dt*.2*vitesse;
   halo.alpha=(.45+Math.sin(temps*2)*.08)*(enCours?.lumiere||1);
   for(const v of vedettes){v.c.pivot.y=Math.sin(temps*1.3+v.c.phase)*8;v.g.alpha=.38+Math.sin(temps*2+v.c.phase)*.1;}
   if(Math.random()<dt*14*vitesse){const a=Math.random()*Math.PI*2;motes.emettre({x:IMG.cx+Math.cos(a)*IMG.rx*.9,y:IMG.cy+Math.sin(a)*IMG.ry*.9,n:1,texture:tex.point,couleurs:[0xffe08a,0xffc2f0,0xc9a6ff],vitesse:[30,70],angle:[-1.8,-1.35],vie:[1.4,2.6],taille:[.3,.7],frottement:1,retrecir:true});}
   motes.maj(dt);eclats.maj(dt);
  }));
 },
 async sortir(){
  for(const d of desabonner)d();desabonner=[];enCours=null;
  $('#ecran-invocation').hidden=true;$('#ecran-invocation').replaceChildren();
  racine.destroy({children:true});
 }
});

function dessinerInterface(){
 const ecran=$('#ecran-invocation'),p=etat.profil,cout=regles.invocation.cost;
 ecran.replaceChildren(
  el('div',{class:'entete'},
   el('button',{type:'button',class:'btn-rond','aria-label':'Retour au village',html:icone('retour'),onclick:()=>{jouer('tap');allerA('village');}}),
   el('div',{class:'ressources'},el('span',{class:'ressource','data-ressource':'gems',html:icone('cristal')+`<span data-valeur="${p.gems}">${nombre(p.gems)}</span>`}))),
  el('div',{class:'info-banniere'},el('strong',{class:'titre-or'},'Sanctuaire des lanternes'),
   el('p',{},'Vedettes : ',el('b',{},'Akari'),' et ',el('b',{},'Tsuki'),' · SSR 5 % · SR 20 % · R 75 %')),
  cadeauDisponible()?el('button',{type:'button',class:'btn btn-laque cadeau-jour','data-action':'cadeau',html:icone('cadeau')+'Cadeau du jour : 300 cristaux',onclick:e=>{const r=regles.invocation.claim(etat.profil,jourLocal());if(!r.ok)return;enregistrer(r.next);jouer('niveau');volerVers(e.currentTarget,'cristal',8);e.currentTarget.remove();}}):null,
  el('div',{class:'boutons-invocation'},
   el('button',{type:'button',class:'btn btn-laque','data-tirage':'1',onclick:()=>invoquer(1)},el('span',{},'Invoquer ×1'),el('small',{html:icone('cristal')+' '+cout})),
   el('button',{type:'button',class:'btn btn-or','data-tirage':'10',onclick:()=>invoquer(10)},el('span',{},'Invoquer ×10'),el('small',{html:icone('cristal')+' '+cout*10})))
 );
 majBoutons();
}
function majBoutons(){
 const g=etat.profil.gems,c=regles.invocation.cost;
 for(const b of document.querySelectorAll('#ecran-invocation [data-tirage]'))b.classList.toggle('manque',g<c*Number(b.dataset.tirage));
}

async function invoquer(n){
 if(enCours)return;
 const r=regles.invocation.summon(etat.profil,n);
 if(!r.ok){jouer('tap');toast(r.error+' Le panier du jour et les victoires en rapportent.',{type:'erreur'});return;}
 // Le résultat est enregistré avant l'animation : quitter en cours de route ne fait rien perdre.
 if(!enregistrer(r.next)){toast('Enregistrement impossible : invocation annulée.',{type:'erreur'});return;}
 const tirages=r.results.map(x=>({...x,h:herosParId(x.id)}));
 const meilleure=tirages.some(t=>t.h.rarity==='SSR')?'SSR':tirages.some(t=>t.h.rarity==='SR')?'SR':'R';
 enCours={vitesse:1,lumiere:1};passer=false;
 const ecran=$('#ecran-invocation');
 for(const n of ecran.children)n.style.visibility='hidden';
 const bouton=el('button',{type:'button',class:'btn-petit passer',onclick:()=>{passer=true;}},'Passer');ecran.append(bouton);
 for(const v of vedettes)animer(300,t=>{v.c.alpha=1-t;},{reel:true});
 await sequenceFaisceau(meilleure);
 if(n===1)await revelation(tirages[0],true);
 else await grilleDix(tirages);
 bouton.remove();
 if(etat.profil.team.length===0){const a=regles.heros.auto(etat.profil);if(a.ok&&enregistrer(a.next))toast('Ton équipe est prête : direction l’Aventure !');}
 for(const v of vedettes)animer(400,t=>{v.c.alpha=t;},{reel:true});
 enCours=null;dessinerInterface();
}

async function sequenceFaisceau(rarete){
 const {H,C}=vue,couleur=RARETES[rarete].couleur;
 jouer('charge');
 const z0=monde.scale.x,b=monde.base;
 const cible={x:C.x+C.w/2,y:H*.62};
 await Promise.race([animer(1500,t=>{
  enCours.vitesse=1+t*9;enCours.lumiere=1+t*2.5;
  const z=z0*(1+.14*t);monde.scale.set(z);monde.position.set(cible.x-(cible.x-b.x)*z/z0,cible.y-(cible.y-b.y)*z/z0);
  if(Math.random()<.7){const a=Math.random()*Math.PI*2,r=hasard(140,220);eclats.emettre({x:cible.x+Math.cos(a)*r,y:cible.y+Math.sin(a)*r*.5,n:1,texture:tex.point,couleurs:[0xffffff,couleur],vitesse:[0,0],vie:[.5,.6],taille:[.4,.7],frottement:1,boucle:(p,k)=>{p.s.x+=(cible.x-p.s.x)*.08;p.s.y+=(cible.y-p.s.y)*.08;}});}
 },{ease:ease.inQuad,reel:true}),attendrePasser()]);
 // Le faisceau tombe du ciel sur le cercle.
 const faisceau=new PIXI.Sprite(tex.faisceau);faisceau.anchor.set(.5,1);faisceau.blendMode='add';faisceau.tint=couleur;faisceau.position.set(cible.x,cible.y);faisceau.scale.set(2.4,0);eclats.addChild(faisceau);
 const coeur=new PIXI.Sprite(tex.faisceau);coeur.anchor.set(.5,1);coeur.blendMode='add';coeur.position.copyFrom(faisceau.position);coeur.scale.set(.8,0);eclats.addChild(coeur);
 await animer(passer?1:280,t=>{faisceau.scale.y=t*(H/512)*1.3;coeur.scale.y=faisceau.scale.y;},{ease:ease.inCubic,reel:true});
 jouer(rarete==='SSR'?'revelationSSR':rarete==='SR'?'revelationSR':'revelationR');
 flash.alpha=rarete==='SSR'?1:.75;animer(rarete==='SSR'?900:550,t=>{flash.alpha*=.9;},{reel:true}).then(()=>flash.alpha=0);
 if(onde){const p=monde.toLocal(cible);onde.center={x:cible.x,y:cible.y};onde.time=0;}
 eclats.emettre({x:cible.x,y:cible.y-40,n:rarete==='SSR'?90:50,texture:tex.etincelle,couleurs:[0xffffff,couleur],vitesse:[180,560],vie:[.6,1.3],taille:[.25,.7],frottement:.94,gravite:120});
 animer(800,t=>{faisceau.alpha=1-t;coeur.alpha=1-t;faisceau.scale.x=2.4*(1+t*2);},{reel:true}).then(()=>{faisceau.destroy();coeur.destroy();});
 animer(700,t=>{const z=z0*(1.14-.14*t);monde.scale.set(z);monde.position.set(cible.x-(cible.x-b.x)*z/z0,cible.y-(cible.y-b.y)*z/z0);enCours&&(enCours.vitesse=10-9*t,enCours.lumiere=3.5-2.5*t);},{ease:ease.outCubic,reel:true});
 await attendre(passer?1:250,{reel:true});
}
function attendrePasser(){return new Promise(r=>{const i=setInterval(()=>{if(passer||!enCours){clearInterval(i);r();}},50);});}

// Révélation d'un héros en grand : rayons colorés, rebond « gelée », nom et rareté.
function revelation(t,attendreToucher){
 return new Promise(async resolve=>{
  const {H,C}=vue,r=RARETES[t.h.rarity];
  const c=new PIXI.Container(),rayons=new PIXI.Sprite(tex.rayons),lueur=new PIXI.Sprite(tex.lueur),s=new PIXI.Sprite(texture(IMAGES_HEROS(t.id)));
  rayons.anchor.set(.5);rayons.blendMode='add';rayons.tint=r.couleur;rayons.alpha=.7;lueur.anchor.set(.5);lueur.blendMode='add';lueur.tint=r.couleur;s.anchor.set(.5,.55);
  c.addChild(rayons,lueur,s);scene.addChild(c);
  const taille=Math.min(C.w*.85,H*.42),k=taille/512;rayons.scale.set(taille/300);lueur.scale.set(taille/70);
  const ressort=new Ressort(200,9);let vie=true;
  const stop=chaqueImage(dt=>{if(!vie)return;rayons.rotation+=dt*.35;const x=ressort.maj(dt);s.scale.set(k*(1-x*.15),k*(1+x*.15));s.y=Math.sin(performance.now()/500)*6;});
  s.scale.set(0);
  await animer(420,u=>{s.scale.set(k*u);},{ease:ease.outBack,reel:true});
  ressort.pousser(2.2);jouer('carte');
  eclats.emettre({x:C.x+C.w/2,y:H*.46,n:t.h.rarity==='SSR'?60:28,texture:tex.etincelle,couleurs:[0xffffff,r.couleur],vitesse:[120,380],vie:[.6,1.2],taille:[.2,.5],frottement:.95});
  const el2=elementDe(t.h);
  const texte=el('div',{class:'revelation'},
   el('div',{class:'nom'},
    el('span',{class:'rarete contour',style:{color:r.css}},t.h.rarity+' '+'★'.repeat(r.etoiles)),el('br'),
    el('strong',{class:'titre-or'},t.h.name),t.isNew?el('span',{class:'nouveau'},'Nouveau !'):null,
    el('p',{},t.h.role+' · ',el('span',{style:{color:el2.css}},t.h.element))),
   attendreToucher?el('p',{class:'suite'},'Touche pour continuer'):null);
  $('#ecran-invocation').append(texte);
  texte.firstChild.animate([{opacity:0,translate:'0 20px'},{opacity:1,translate:'0 0'}],{duration:350,easing:'ease-out'});
  const fin=()=>{vie=false;stop();texte.remove();animer(220,u=>{c.alpha=1-u;},{reel:true}).then(()=>c.destroy({children:true}));resolve();};
  if(attendreToucher){texte.onclick=()=>{jouer('tap');fin();};}
  else setTimeout(fin,1400);
 });
}

// Dix cartes s'envolent du cercle et se retournent l'une après l'autre ; SR et SSR se font attendre.
async function grilleDix(tirages){
 const ecran=$('#ecran-invocation');
 const grille=el('div',{class:'grille-dix'});
 const cartes=tirages.map((t,i)=>{
  const r=RARETES[t.h.rarity],e=elementDe(t.h);
  const carte=el('button',{type:'button',class:'carte-dix','data-rarete':t.h.rarity,style:{'--rar':r.css,'--el':e.css},'aria-label':t.h.name+', '+t.h.rarity+(t.isNew?', nouveau':'')},
   el('span',{class:'dos'}),
   el('span',{class:'face'},el('img',{src:IMAGES_HEROS(t.id),alt:''}),el('div',{},el('small',{},t.h.rarity),el('b',{},t.h.name)),t.isNew?el('span',{class:'nouveau'},'Nouveau'):null));
  carte.onclick=()=>{if(carte.classList.contains('retournee')&&!enDetail){enDetail=true;revelation(t,true).then(()=>{enDetail=false;});}};
  grille.append(carte);return carte;
 });
 let enDetail=false;
 ecran.append(grille);
 cartes.forEach((c,i)=>c.animate([{opacity:0,scale:.3,translate:'0 120px'},{opacity:1,scale:1,translate:'0 0'}],{duration:passer?1:360,delay:passer?0:i*45,easing:'cubic-bezier(.2,.9,.3,1.3)',fill:'backwards'}));
 await attendre(passer?1:700,{reel:true});
 for(const [i,c] of cartes.entries()){
  const rar=tirages[i].h.rarity;
  if(!passer&&rar!=='R')await attendre(rar==='SSR'?650:300,{reel:true});
  c.classList.add('retournee');jouer(rar==='SSR'?'revelationSSR':rar==='SR'?'revelationSR':'carte');
  if(rar!=='R'){const b=c.getBoundingClientRect();eclats.emettre({x:b.left+b.width/2,y:b.top+b.height/2,n:rar==='SSR'?40:18,texture:tex.etincelle,couleurs:[0xffffff,RARETES[rar].couleur],vitesse:[100,300],vie:[.5,1],taille:[.15,.4],frottement:.94});}
  if(!passer)await attendre(rar==='R'?110:220,{reel:true});
 }
 const suite=el('button',{type:'button',class:'btn btn-or',style:{position:'absolute',left:'50%',translate:'-50% 0',bottom:'calc(28px + var(--bas))',pointerEvents:'auto'}},'Continuer');
 ecran.append(suite);suite.animate([{opacity:0,translate:'-50% 16px'},{opacity:1,translate:'-50% 0'}],{duration:300});
 await new Promise(r=>{suite.onclick=()=>{jouer('tap');r();};});
 grille.remove();suite.remove();
 const nouveaux=tirages.filter(t=>t.isNew).length;
 if(nouveaux)toast(nouveaux+(nouveaux>1?' nouveaux héros rejoignent':' nouveau héros rejoint')+' le village !');
}
