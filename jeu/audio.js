// Dumpling Legends — musique générée en direct et bruitages (Web Audio). Aucun fichier, aucune licence.
// Gamme « in » japonaise sur ré (ré, mi♭, sol, la, si♭) : koto pincé, nappes, carillons, tambours taiko.
const GAMME=[0,1,5,7,8]; // demi-tons depuis ré
const RE2=73.42;
const freq=(degre,octave=0)=>{const n=GAMME.length,o=Math.floor(degre/n),d=((degre%n)+n)%n;return RE2*Math.pow(2,octave+o+GAMME[d]/12);};
const hasard=(a,b)=>a+Math.random()*(b-a);

export const son={ctx:null,maitre:null,busMusique:null,busEffets:null,reverb:null,musiqueActive:true,effetsActifs:true,morceau:null,planif:null,prochain:0,pas:0};

export function initialiserAudio(){
 if(son.ctx){if(son.ctx.state==='suspended')son.ctx.resume();return true;}
 const C=window.AudioContext||window.webkitAudioContext;if(!C)return false;
 try{
  const ctx=new C();son.ctx=ctx;
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.connect(ctx.destination);
  son.maitre=ctx.createGain();son.maitre.gain.value=.8;son.maitre.connect(comp);
  son.reverb=ctx.createConvolver();son.reverb.buffer=impulsion(ctx,2.6);const retour=ctx.createGain();retour.gain.value=.55;son.reverb.connect(retour).connect(son.maitre);
  son.busMusique=ctx.createGain();son.busMusique.gain.value=son.musiqueActive?.42:0;son.busMusique.connect(son.maitre);
  son.envoiMusique=ctx.createGain();son.envoiMusique.gain.value=.5;son.busMusique.connect(son.envoiMusique).connect(son.reverb);
  son.busEffets=ctx.createGain();son.busEffets.gain.value=son.effetsActifs?.7:0;son.busEffets.connect(son.maitre);
  son.envoiEffets=ctx.createGain();son.envoiEffets.gain.value=.18;son.busEffets.connect(son.envoiEffets).connect(son.reverb);
  document.addEventListener('visibilitychange',()=>{if(!son.ctx)return;if(document.hidden)son.ctx.suspend();else son.ctx.resume();});
  return true;
 }catch{son.ctx=null;return false;}
}
function impulsion(ctx,duree){const n=Math.floor(ctx.sampleRate*duree),b=ctx.createBuffer(2,n,ctx.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3.2);}return b;}
export function reglerMusique(actif){son.musiqueActive=actif;if(son.busMusique)son.busMusique.gain.setTargetAtTime(actif?.42:0,son.ctx.currentTime,.2);}
export function reglerEffets(actif){son.effetsActifs=actif;if(son.busEffets)son.busEffets.gain.setTargetAtTime(actif?.7:0,son.ctx.currentTime,.05);}

/* ---------------- Instruments ---------------- */
function enveloppe(g,t,a,v,dec){g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+dec);}
function koto(f,t,{vol=.22,dec=1.4,bus=son.busMusique,brillance=3200}={}){
 const c=son.ctx,o1=c.createOscillator(),o2=c.createOscillator(),filtre=c.createBiquadFilter(),g=c.createGain();
 o1.type='triangle';o2.type='sawtooth';o1.frequency.setValueAtTime(f*1.012,t);o1.frequency.exponentialRampToValueAtTime(f,t+.06);o2.frequency.setValueAtTime(f*1.012,t);o2.frequency.exponentialRampToValueAtTime(f,t+.06);
 const g2=c.createGain();g2.gain.value=.35;
 filtre.type='lowpass';filtre.Q.value=2;filtre.frequency.setValueAtTime(brillance,t);filtre.frequency.exponentialRampToValueAtTime(600,t+dec*.6);
 enveloppe(g,t,.004,vol,dec);
 o1.connect(filtre);o2.connect(g2).connect(filtre);filtre.connect(g).connect(bus);
 o1.start(t);o2.start(t);o1.stop(t+dec+.1);o2.stop(t+dec+.1);
}
function nappe(fs,t,duree,{vol=.06,bus=son.busMusique}={}){
 const c=son.ctx,g=c.createGain(),filtre=c.createBiquadFilter();filtre.type='lowpass';filtre.frequency.value=1100;
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+duree*.35);g.gain.setValueAtTime(vol,t+duree*.65);g.gain.exponentialRampToValueAtTime(.0001,t+duree);
 for(const f of fs)for(const d of [-4,4]){const o=c.createOscillator();o.type='triangle';o.frequency.value=f;o.detune.value=d;o.connect(filtre);o.start(t);o.stop(t+duree+.1);}
 filtre.connect(g).connect(bus);
}
function carillon(f,t,{vol=.08,bus=son.busMusique}={}){const c=son.ctx,o=c.createOscillator(),o2=c.createOscillator(),g=c.createGain();o.type='sine';o2.type='sine';o.frequency.value=f;o2.frequency.value=f*2.76;const g2=c.createGain();g2.gain.value=.25;enveloppe(g,t,.002,vol,2.6);o.connect(g);o2.connect(g2).connect(g);g.connect(bus);o.start(t);o2.start(t);o.stop(t+2.8);o2.stop(t+2.8);}
function bruit(t,duree,{vol=.4,frequence=1200,type='bandpass',q=.8,vers=null,bus=son.busEffets}={}){
 const c=son.ctx,n=Math.max(1,Math.floor(c.sampleRate*duree)),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;
 const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(frequence,t);if(vers)f.frequency.exponentialRampToValueAtTime(vers,t+duree);
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+duree);s.connect(f).connect(g).connect(bus);s.start(t);s.stop(t+duree+.02);
}
function ton(f,t,{duree=.2,type='sine',vol=.3,vers=null,attaque=.004,bus=son.busEffets}={}){
 const c=son.ctx,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(vers)o.frequency.exponentialRampToValueAtTime(vers,t+duree);enveloppe(g,t,attaque,vol,duree);o.connect(g).connect(bus);o.start(t);o.stop(t+attaque+duree+.05);
}
function taiko(t,{vol=.9,grand=true,bus=son.busMusique}={}){ton(grand?118:180,t,{duree:grand?.55:.25,vers:grand?46:90,vol,bus});bruit(t,grand?.16:.08,{vol:vol*.5,frequence:grand?380:900,type:'lowpass',bus});}
function rebord(t,{vol=.12,bus=son.busMusique}={}){bruit(t,.05,{vol,frequence:2800,q:3,bus});}

/* ---------------- Morceaux ---------------- */
const MORCEAUX={
 village:{tempo:74,pas:2,etat:{deg:7,repos:0},
  jouer(i,t,e){
   const mesure=Math.floor(i/8),dansMesure=i%8;
   if(i%32===0){const accords=[[0,4,5],[2,5,7],[1,3,6],[0,2,4]][Math.floor(i/32)%4];nappe(accords.map(d=>freq(d,1)),t,this.duree*32,{vol:.05});nappe([freq(0,0),freq(3,0)],t,this.duree*32,{vol:.04});}
   if(e.repos>0){e.repos--;return;}
   const fort=dansMesure%2===0,p=fort?.62:.32;
   if(Math.random()<p){e.deg=Math.max(3,Math.min(13,e.deg+Math.round(hasard(-2.4,2.4))));koto(freq(e.deg,1),t,{vol:fort?.2:.13});if(Math.random()<.18)koto(freq(e.deg+1,1),t+this.duree*.5,{vol:.1,dec:.9});}
   if(dansMesure===7&&Math.random()<.4)e.repos=Math.floor(hasard(2,6));
   if(Math.random()<.035)carillon(freq(Math.floor(hasard(10,15)),2),t);
   if(mesure%4===3&&dansMesure===6)koto(freq(0,1),t,{vol:.12,dec:2});
  }},
 combat:{tempo:132,pas:4,etat:{riff:0},
  jouer(i,t,e){
   const p=i%16,barre=Math.floor(i/16);
   if([0,6,8,11].includes(p))taiko(t,{vol:p===0?.95:.7});
   if([4,12].includes(p))rebord(t,{vol:.16});
   if(p%2===1)rebord(t,{vol:.04});
   const basse=[0,0,null,0,null,3,null,4,0,0,null,0,null,2,null,4][p];
   if(basse!==null)koto(freq(basse,0),t,{vol:.22,dec:.35,brillance:900});
   if(p===0&&barre%2===0)e.riff=Math.floor(hasard(0,4));
   const riffs=[[5,null,7,8,null,7,5,null,4,null,5,7,null,5,4,null],[8,7,5,null,4,5,null,7,8,null,10,null,9,8,7,null],[10,null,9,null,8,7,null,8,10,null,12,null,10,9,8,null],[5,7,8,10,null,8,7,null,5,null,4,null,3,4,5,null]];
   if(barre%4!==3){const d=riffs[e.riff][p];if(d!==null)koto(freq(d,1),t,{vol:.15,dec:.5});}
   else if(p%4===0)koto(freq(10+p/4,1),t,{vol:.18,dec:.8});
   if(p===0&&barre%8===0)nappe([freq(0,1),freq(3,1),freq(5,1)],t,this.duree*64,{vol:.035});
  }},
 invocation:{tempo:84,pas:4,etat:{},
  jouer(i,t){
   const p=i%16;
   if(i%64===0)nappe([freq(0,1),freq(3,1),freq(5,2),freq(7,2)],t,this.duree*64,{vol:.05});
   if(p%2===0)koto(freq([5,7,8,10,12,10,8,7][(i/2)%8|0],2),t,{vol:.08,dec:1.6,brillance:4500});
   if(Math.random()<.06)carillon(freq(Math.floor(hasard(12,17)),2),t,{vol:.06});
  }}
};
for(const m of Object.values(MORCEAUX))m.duree=60/m.tempo/m.pas;

export function jouerMusique(nom){
 if(!son.ctx)return;
 if(son.morceau===nom)return;
 son.morceau=nom;
 const m=MORCEAUX[nom];if(son.planif){clearInterval(son.planif);son.planif=null;}
 if(!m)return;
 son.prochain=son.ctx.currentTime+.1;son.pas=0;
 son.planif=setInterval(()=>{
  if(!son.ctx||son.ctx.state!=='running')return;
  while(son.prochain<son.ctx.currentTime+.15){try{m.jouer(son.pas,son.prochain,m.etat);}catch{}son.prochain+=m.duree;son.pas++;}
 },30);
}
export function arreterMusique(){son.morceau=null;if(son.planif){clearInterval(son.planif);son.planif=null;}}

/* ---------------- Bruitages ---------------- */
const BRUITS={
 tap(t){ton(880,t,{duree:.06,type:'triangle',vol:.12});ton(1320,t+.03,{duree:.08,type:'sine',vol:.08});},
 ouvrir(t){bruit(t,.22,{vol:.18,frequence:500,vers:2600});ton(660,t+.05,{duree:.12,type:'triangle',vol:.08});},
 whoosh(t){bruit(t,.2,{vol:.3,frequence:700,vers:2800,q:1.4});},
 coup(t){bruit(t,.08,{vol:.45,frequence:1500});ton(160,t,{duree:.12,vers:55,vol:.55});},
 coupLourd(t){bruit(t,.28,{vol:.55,frequence:600,type:'lowpass',vers:120});ton(95,t,{duree:.36,vers:36,vol:.8});ton(60,t+.02,{duree:.4,vol:.4});},
 fleche(t){bruit(t,.14,{vol:.22,frequence:3200,vers:900,q:3});ton(1400,t,{duree:.08,vers:700,type:'triangle',vol:.06});},
 magie(t){ton(420,t,{duree:.3,vers:1300,type:'sawtooth',vol:.08});ton(1760,t+.12,{duree:.35,type:'triangle',vol:.12});bruit(t+.05,.25,{vol:.15,frequence:3000,q:2});},
 explosion(t){bruit(t,.5,{vol:.6,frequence:900,type:'lowpass',vers:80});ton(70,t,{duree:.5,vers:30,vol:.7});},
 soin(t){[784,988,1175,1568].forEach((f,i)=>ton(f,t+i*.07,{duree:.35,type:'sine',vol:.12}));},
 bouclier(t){ton(523,t,{duree:.4,type:'triangle',vol:.16});ton(784,t,{duree:.45,vol:.1});ton(1046,t+.05,{duree:.4,vol:.06});},
 ko(t){bruit(t,.35,{vol:.3,frequence:1400,type:'lowpass',vers:160});ton(440,t,{duree:.3,vers:110,type:'square',vol:.05});ton(1200,t+.15,{duree:.5,vers:2400,vol:.04});},
 gong(t){ton(98,t,{duree:2.2,vol:.5,attaque:.01});ton(196,t,{duree:1.6,vol:.2,type:'triangle'});ton(293,t+.01,{duree:1.2,vol:.1});bruit(t,.5,{vol:.25,frequence:400,vers:3000,q:.6});},
 ultime(t){bruit(t,.45,{vol:.35,frequence:400,vers:4000,q:1});ton(220,t,{duree:.5,vers:880,type:'sawtooth',vol:.06});taiko(t+.35,{vol:.9,bus:son.busEffets});},
 charge(t){ton(200,t,{duree:1.6,vers:1600,type:'sawtooth',vol:.05,attaque:.3});bruit(t,1.6,{vol:.12,frequence:300,vers:5000,q:.5});},
 revelationR(t){[1046,1318].forEach((f,i)=>ton(f,t+i*.08,{duree:.5,type:'triangle',vol:.14}));},
 revelationSR(t){[784,988,1318,1568].forEach((f,i)=>ton(f,t+i*.07,{duree:.6,type:'triangle',vol:.14}));bruit(t,.4,{vol:.15,frequence:4000,q:2});},
 revelationSSR(t){taiko(t,{vol:1,bus:son.busEffets});[523,659,784,1046,1318,1568,2093].forEach((f,i)=>ton(f,t+.1+i*.06,{duree:.9,type:'triangle',vol:.14}));bruit(t+.1,.9,{vol:.2,frequence:5000,q:1.5});},
 carte(t){bruit(t,.08,{vol:.2,frequence:2200,q:1.2});ton(1100,t+.02,{duree:.07,type:'triangle',vol:.06});},
 etoile(t,i=0){ton(1046*Math.pow(1.26,i),t,{duree:.45,type:'triangle',vol:.18});taiko(t,{vol:.5,grand:false,bus:son.busEffets});},
 piece(t){ton(1568,t,{duree:.08,type:'square',vol:.04});ton(2093,t+.06,{duree:.2,type:'square',vol:.04});},
 niveau(t){[523,659,784,1046].forEach((f,i)=>ton(f,t+i*.06,{duree:.25,type:'square',vol:.05}));bruit(t+.2,.4,{vol:.12,frequence:6000,q:2});},
 victoire(t){taiko(t,{vol:1,bus:son.busEffets});[freq(5,2),freq(7,2),freq(8,2),freq(10,2)].forEach((f,i)=>koto(f,t+.12+i*.12,{vol:.3,dec:1.2,bus:son.busEffets}));nappe([freq(5,1),freq(8,1),freq(10,2)],t+.6,2.4,{vol:.1,bus:son.busEffets});taiko(t+.6,{vol:.8,bus:son.busEffets});},
 defaite(t){[freq(10,1),freq(8,1),freq(6,1),freq(5,1)].forEach((f,i)=>koto(f,t+i*.28,{vol:.24,dec:1.4,bus:son.busEffets}));}
};
export function jouer(nom,{retard=0,...args}={}){
 if(!son.ctx||!son.effetsActifs)return;
 try{BRUITS[nom]?.(son.ctx.currentTime+retard,args.i);}catch{}
}
