// Héros : collection, fiche sur son socle (niveau, rang, équipe) et composition de l'équipe.
import {declarerScene,allerA,$,el,nombre,compter,toast,etat,regles,enregistrer,herosParId,IMAGES_HEROS,RARETES,ELEMENTS,ecouter} from './noyau.js';
import {jouer,jouerMusique} from './audio.js';
import {icone} from './icones.js';
import {majBarreHaut} from './hud.js';

const ORDRE={SSR:0,SR:1,R:2};
let onglet='collection',desabonner=[],ficheOuverte=null;

declarerScene('heros',{
 async entrer({onglet:o}={}){
  jouerMusique('village');onglet=o||'collection';ficheOuverte=null;
  $('#ecran-heros').hidden=false;dessiner();
  desabonner.push(ecouter('profil',()=>{majBarreHaut();if(ficheOuverte)afficherFiche(ficheOuverte,false);dessinerListe();}));
 },
 async sortir(){for(const d of desabonner)d();desabonner=[];const e=$('#ecran-heros');e.hidden=true;e.replaceChildren();}
});

function dessiner(){
 const p=etat.profil;
 $('#ecran-heros').replaceChildren(
  el('div',{class:'entete'},
   el('button',{type:'button',class:'btn-rond','aria-label':'Retour au village',html:icone('retour'),onclick:()=>{jouer('tap');allerA('village');}}),
   el('div',{class:'ressources'},el('span',{class:'ressource','data-ressource':'coins',html:icone('piece')+`<span data-valeur="${p.coins}">${nombre(p.coins)}</span>`}))),
  el('div',{class:'onglets-heros'},
   el('button',{type:'button','aria-pressed':onglet==='collection'?'true':'false',onclick:()=>{jouer('tap');onglet='collection';dessiner();}},'Collection'),
   el('button',{type:'button','aria-pressed':onglet==='equipe'?'true':'false',onclick:()=>{jouer('tap');onglet='equipe';dessiner();}},'Équipe')),
  el('div',{class:'zone-liste'})
 );
 dessinerListe();
}
function carte(h,{equipe=false}={}){
 const p=etat.profil,possede=!!p.owned[h.id],v=p.progress[h.id],r=RARETES[h.rarity],e=ELEMENTS[h.element]||ELEMENTS.Terre;
 return el('button',{type:'button',class:'carte-heros'+(possede?'':' absent')+(p.team.includes(h.id)?' dans-equipe':''),'data-heros':h.id,'data-rarete':h.rarity,style:{'--rar':r.css,'--el':e.css},
  'aria-label':h.name+(possede?`, niveau ${v.level}`:', non obtenu')+(p.team.includes(h.id)?', dans l’équipe':''),
  onclick:()=>{jouer('tap');if(!possede){toast(h.name+' t’attend au sanctuaire d’invocation.');return;}if(equipe)basculer(h.id);else afficherFiche(h.id,true);}},
  el('img',{src:IMAGES_HEROS(h.id),alt:'',loading:'lazy'}),
  possede?el('span',{class:'niv'},'Niv. '+v.level):null,
  el('span',{class:'rar contour'},h.rarity),
  el('span',{class:'bas'},el('b',{},h.name),el('small',{},h.role+' · '+h.element)));
}
function dessinerListe(){
 const zone=$('#ecran-heros .zone-liste');if(!zone)return;
 const p=etat.profil,tous=[...regles.invocation.heroes].sort((a,b)=>(!!p.owned[b.id])-(!!p.owned[a.id])||ORDRE[a.rarity]-ORDRE[b.rarity]||regles.heros.power(b.id,p)-regles.heros.power(a.id,p));
 if(onglet==='collection'){
  const n=Object.keys(p.owned).length;
  zone.replaceChildren(el('div',{class:'liste-heros defile'},...tous.map(h=>carte(h))),
   el('p',{class:'lecteur'},n+' héros sur 12'));
  return;
 }
 const slots=Array.from({length:5},(_,i)=>{const id=p.team[i];return el('div',{class:'slot'+(id?' plein':'')},id?el('img',{src:IMAGES_HEROS(id),alt:herosParId(id).name}):el('span',{},'+'));});
 const puissance=el('b',{'data-valeur':regles.heros.teamPower(p)},nombre(regles.heros.teamPower(p)));
 zone.replaceChildren(
  el('div',{class:'equipe-slots'},...slots),
  el('div',{class:'liste-heros defile',style:{top:'calc(112px + var(--haut) + (min(var(--colonne),100vw) - 48px)/5*1.25 + 12px)'}},
   el('div',{style:{gridColumn:'1/-1',display:'flex',alignItems:'center',justifyContent:'space-between',gap:'10px'}},
    el('div',{class:'puissance',style:{margin:0},html:icone('heros')+' Puissance '},puissance),
    el('button',{type:'button',class:'btn btn-laque',style:{minHeight:'40px',fontSize:'1rem'},onclick:()=>{jouer('niveau');const r=regles.heros.auto(etat.profil);if(r.ok)enregistrer(r.next);}},'Auto')),
   ...tous.filter(h=>p.owned[h.id]).map(h=>carte(h,{equipe:true})),
   Object.keys(p.owned).length?null:el('p',{style:{gridColumn:'1/-1',textAlign:'center',fontWeight:800}},'Aucun héros pour l’instant : direction le sanctuaire !'))
 );
}
function basculer(id){
 const r=regles.heros.toggle(etat.profil,id);
 if(!r.ok){toast(r.error,{type:'erreur'});return;}
 enregistrer(r.next);jouer(r.next.team.includes(id)?'ouvrir':'tap');
}

function afficherFiche(id,entree){
 ficheOuverte=id;
 const p=etat.profil,h=herosParId(id),s=regles.heros.stats(id,p),r=RARETES[h.rarity],e=ELEMENTS[h.element]||ELEMENTS.Terre;
 const cout=s.level<regles.heros.maxLevel?regles.heros.levelCost(id,p):null,doublons=(p.owned[id]||1)-1,dansEquipe=p.team.includes(id);
 const ancienne=$('#ecran-heros .fiche');
 const fiche=el('div',{class:'fiche',style:{'--el':e.css}},
  el('div',{class:'entete'},el('button',{type:'button',class:'btn-rond','aria-label':'Fermer la fiche',html:icone('retour'),onclick:()=>{jouer('tap');ficheOuverte=null;fiche.remove();}})),
  el('div',{class:'scene-heros'},el('span',{class:'socle'}),el('img',{src:IMAGES_HEROS(id),alt:''})),
  el('div',{class:'infos'},
   el('h3',{class:'titre-or'},h.name),
   el('div',{class:'badges'},el('span',{class:'badge',style:{'--c':r.css,color:r.css}},h.rarity+' '+'★'.repeat(s.rank)),el('span',{class:'badge'},h.role),el('span',{class:'badge',style:{'--c':e.css,color:e.css}},h.element),el('span',{class:'badge'},'Niv. '+s.level+' / '+regles.heros.maxLevel)),
   el('div',{class:'stats'},...[['PV',s.hp],['ATQ',s.atk],['DÉF',s.def],['VIT',s.spd]].map(([n,v])=>el('div',{class:'stat'},el('small',{},n),el('b',{'data-stat':n},nombre(v))))),
   el('p',{class:'competence'},el('b',{},'Ultime · '+s.active[0]),s.active[1]),
   el('p',{class:'competence'},el('b',{},'Passif · '+s.passive[0]),s.passive[1]),
   el('button',{type:'button',class:'btn btn-or large','data-action':'niveau',disabled:cout===null||null,onclick:()=>ameliorer(id)},cout===null?'Niveau maximum':el('span',{class:'prix',html:`Niveau +1 <small>${icone('piece')} ${nombre(cout)}</small>`})),
   el('div',{class:'ligne-actions'},
    el('button',{type:'button',class:'btn btn-laque',disabled:!doublons||s.rank>=regles.heros.maxRank||null,onclick:()=>promouvoir(id)},s.rank>=regles.heros.maxRank?'Rang max.':el('span',{class:'empile'},'Rang +1',el('small',{},doublons?doublons+' doublon'+(doublons>1?'s':''):'Doublon requis'))),
    el('button',{type:'button',class:'btn btn-laque',onclick:()=>basculer(id)},dansEquipe?'Retirer':'Dans l’équipe')))
 );
 if(ancienne)ancienne.replaceWith(fiche);else $('#ecran-heros').append(fiche);
 if(entree){fiche.animate([{opacity:0},{opacity:1}],{duration:220});fiche.querySelector('.scene-heros img').animate([{scale:'.2',translate:'0 60px'},{scale:'1.12',translate:'0 0',offset:.7},{scale:'1'}],{duration:520,easing:'cubic-bezier(.2,.9,.3,1.3)'});}
}
function eclatNiveau(){
 const img=$('#ecran-heros .fiche .scene-heros img');if(!img)return;
 img.animate([{scale:'1',filter:'brightness(1)'},{scale:'1.15 .9',filter:'brightness(2)',offset:.3},{scale:'.95 1.08',offset:.6},{scale:'1',filter:'brightness(1)'}],{duration:620,easing:'ease-out'});
 const scene=$('#ecran-heros .fiche .scene-heros');
 for(let i=0;i<18;i++){const t=el('i',{style:{position:'absolute',left:'50%',bottom:'22%',width:'10px',height:'10px',borderRadius:'2px',background:i%2?'#ffe08a':'#fff',boxShadow:'0 0 10px #ffd36e',pointerEvents:'none'}});scene.append(t);
  const a=Math.random()*Math.PI-Math.PI,d=80+Math.random()*120;
  t.animate([{transform:'translate(-50%,0) scale(1)',opacity:1},{transform:`translate(calc(-50% + ${Math.cos(a)*d}px),${Math.sin(a)*d}px) scale(.2) rotate(${Math.random()*360}deg)`,opacity:0}],{duration:700+Math.random()*300,easing:'cubic-bezier(.2,.8,.3,1)'}).finished.then(()=>t.remove());}
 const texte=el('strong',{class:'titre-or',style:{position:'absolute',top:'44%',left:0,right:0,textAlign:'center',fontSize:'2.2rem',pointerEvents:'none'}},'Niveau +1 !');scene.append(texte);
 texte.animate([{opacity:0,translate:'0 20px',scale:.6},{opacity:1,translate:'0 0',scale:1.1,offset:.3},{opacity:0,translate:'0 -30px',scale:1}],{duration:1100}).finished.then(()=>texte.remove());
}
function ameliorer(id){
 const r=regles.heros.upgrade(etat.profil,id);
 if(!r.ok){toast(r.error+' Les victoires en rapportent.',{type:'erreur'});return;}
 enregistrer(r.next);jouer('niveau');eclatNiveau();
}
function promouvoir(id){
 const r=regles.heros.promote(etat.profil,id);
 if(!r.ok){toast(r.error,{type:'erreur'});return;}
 enregistrer(r.next);jouer('revelationSR');eclatNiveau();toast('Rang supérieur atteint !');
}
