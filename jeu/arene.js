// Arènes de combat : décors peints en pixel art HD par outils/arenes/arenes.py, assemblés ici en calques.
// Fond (ciel, architecture) et sol couvrent toute la largeur ; les accessoires latéraux s'accrochent aux bords
// de la zone de bataille, le premier plan passe devant les héros ; les lumières vacillent.
import {PIXI,tex} from './noyau.js';
import ARENES from './arenes-donnees.js';

// Lieux du jeu → arène. Les illustrations d'Aventure restent les vignettes des menus.
const PAR_ILLUSTRATION={lanterns:'lanternes',mist:'brume',celestial:'celeste',forge:'forge',jade:'jade',moon:'lune',treasure:'tresor'};
export function areneDe(fond){
 const m=/adventure-([a-z]+)-illustration/.exec(fond||'');
 const id=m&&PAR_ILLUSTRATION[m[1]];
 return ARENES[id]?id:'lanternes';
}
export const infosArene=id=>ARENES[id]||ARENES.lanternes;
export const imagesArene=id=>infosArene(id).calques.map(k=>k.src);

// Construit l'arène pour un écran W × H ; zone : largeur de la bataille (pixels écran).
export function construireArene(id,W,H,zone,resolution=1){
 const A=infosArene(id),K=ARENES.cadre;
 const s=Math.max(H/K.h,W/K.large);
 const ox=W/2-K.large/2*s,oy=H*(K.ysol/K.h)-K.ysol*s;
 // Les accessoires se tiennent juste à l'extérieur de la bataille, jamais hors de l'écran.
 const demi=Math.min(W/2/s,Math.max(K.l/2,zone/2/s+40));
 const ancre={gauche:K.large/2-demi,droite:K.large/2+demi,centre:0};
 const net=s*resolution>=1.9;
 const arriere=new PIXI.Container(),avant=new PIXI.Container(),lumieres=[],balance=[];
 const ordre={sol:0,fond:1,decor:2,avant:3};
 for(const k of [...A.calques].sort((a,b)=>ordre[a.plan]-ordre[b.plan])){
  const t=PIXI.Texture.from(k.src);
  t.source.scaleMode=net?'nearest':'linear';
  const sp=new PIXI.Sprite(t);sp.label='arene-'+k.nom;
  sp.position.set(ox+(ancre[k.ancre]+k.x)*s,oy+k.y*s);sp.scale.set(s);
  (k.plan==='avant'?avant:arriere).addChild(sp);
  if(/branche|cerisier|bambou|saule/.test(k.nom)){
   // Les branches bougent un peu dans le vent : pivot côté tronc.
   const droite=k.ancre==='droite';
   sp.pivot.set(droite?k.l:0,0);sp.x+=droite?k.l*s:0;
   balance.push({sp,phase:Math.random()*6,amp:k.plan==='avant'?.012:.006});
  }
 }
 for(const L of A.lumieres){
  const g=new PIXI.Sprite(tex.lueur);g.anchor.set(.5);g.blendMode='add';
  g.tint=parseInt(L.couleur.slice(1),16);
  g.position.set(ox+(ancre[L.ancre]+L.x)*s,oy+L.y*s);
  const r=L.rayon*s/50;g.scale.set(r,r*(L.sorte==='soleil'?.7:1));
  const base=(L.sorte==='soleil'?.32:.55)*(L.force||1);g.alpha=base;
  arriere.addChild(g);
  lumieres.push({g,base,phase:Math.random()*9,vif:L.sorte==='flamme'});
 }
 function maj(t){
  for(const l of lumieres){
   const f=l.vif?.82+Math.sin(t*7.3+l.phase)*.08+Math.sin(t*13.1+l.phase*2)*.06+Math.sin(t*2.1+l.phase)*.04:.9+Math.sin(t*.6+l.phase)*.1;
   l.g.alpha=l.base*f;
  }
  for(const b of balance)b.sp.rotation=Math.sin(t*.9+b.phase)*b.amp+Math.sin(t*2.3+b.phase)*b.amp*.3;
 }
 return {arriere,avant,maj,echelle:s,ysol:oy+K.ysol*s,ambiance:A.ambiance,teinte:A.teinte};
}
