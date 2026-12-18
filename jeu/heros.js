// Héros : collection filtrable, fiche sur socle (aperçu, équipement), composition de l'équipe.
import {declarerScene,allerA,$,el,nombre,toast,etat,regles,enregistrer,herosParId,IMAGES_HEROS,RARETES,ELEMENTS,ecouter} from './noyau.js';
import {jouer,jouerMusique} from './audio.js';
import {icone} from './icones.js';
import {majBarreHaut,navBas} from './hud.js';
import {carteHeros,carteObjet,iconeElement,iconeRole,etoiles,onglets,ouvrirFeuille,fermerFeuille,texteBonus,NOMS_STATS} from './ui.js';

const ORDRE={SSR:0,SR:1,R:2};
const FILTRES=['Tous','Feu','Eau','Nature','Foudre','Glace','Vent','Terre','Lune','Ombre'];
let onglet='collection',filtre='Tous',desabonner=[],ficheOuverte=null,ongletFiche='apercu';

declarerScene('heros',{
 async entrer({onglet:o,heros}={}){
  jouerMusique('village');onglet=o||'collection';ficheOuverte=null;ongletFiche='apercu';
  const e=$('#ecran-heros');e.hidden=false;e.classList.add('ecran-menu');dessiner();
  if(heros&&etat.profil.owned[heros])afficherFiche(heros,true);
  desabonner.push(ecouter('profil',()=>{majBarreHaut();dessinerListe();if(ficheOuverte)afficherFiche(ficheOuverte,false);}));
 },
 async sortir(){for(const d of desabonner)d();desabonner=[];fermerFeuille(true);const e=$('#ecran-heros');e.hidden=true;e.replaceChildren();}
});

function dessiner(){
 const p=etat.profil;
 $('#ecran-heros').replaceChildren(
  el('button',{type:'button',class:'btn-rond',style:{position:'absolute',top:'calc(10px + var(--haut))',left:'10px'},'aria-label':'Retour au village',html:icone('retour'),onclick:()=>{jouer('tap');allerA('village');}}),
  el('h2',{class:'titre-ecran titre-or'},onglet==='equipe'?'Équipe':'Héros'),
  el('div',{class:'zone'},
   onglets([['collection','Collection'],['equipe','Équipe']],onglet,o=>{onglet=o;dessiner();}),
   el('div',{class:'contenu-liste',style:{display:'contents'}})),
  navBas('heros')
 );
 dessinerListe();
}
function trier(liste){const p=etat.profil;return [...liste].sort((a,b)=>(!!p.owned[b.id])-(!!p.owned[a.id])||ORDRE[a.rarity]-ORDRE[b.rarity]||regles.heros.power(b.id,p)-regles.heros.power(a.id,p));}
function dessinerListe(){
 const zone=$('#ecran-heros .contenu-liste');if(!zone)return;
 const p=etat.profil;
 if(onglet==='collection'){
  const tous=trier(regles.invocation.heroes.filter(h=>filtre==='Tous'||h.element===filtre));
  const n=Object.keys(p.owned).length;
  zone.replaceChildren(
   el('div',{class:'filtres'},...FILTRES.map(f=>el('button',{type:'button','aria-pressed':f===filtre?'true':'false','aria-label':f==='Tous'?'Tous les éléments':f,html:f==='Tous'?'Tous · '+n+'/12':iconeElement(f),onclick:()=>{jouer('tap');filtre=f;dessinerListe();}}))),
   el('div',{class:'defile'},el('div',{class:'grille h4'},...tous.map(h=>carteHeros(h,{sur:()=>{jouer('tap');if(!p.owned[h.id]){toast(h.name+' t’attend au sanctuaire d’invocation.');return;}afficherFiche(h.id,true);}}))))
  );
  return;
 }
 const slots=Array.from({length:5},(_,i)=>{const id=p.team[i],h=id&&herosParId(id);
  return h?carteHeros(h,{taille:'petite',sur:()=>{jouer('tap');basculer(id);}}):el('span',{class:'carte-o vide',style:{aspectRatio:'.8'}},el('span',{class:'fond'}),el('span',{class:'plus'},'+'));});
 zone.replaceChildren(
  el('div',{class:'cadre',style:{padding:'4px 2px 2px'}},
   el('div',{style:{display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:'6px'}},...slots),
   el('div',{style:{display:'flex',alignItems:'center',justifyContent:'space-between',marginTop:'10px'}},
    el('div',{class:'puissance',style:{margin:0},html:icone('epee')+' Puissance <b data-puissance>'+nombre(regles.heros.teamPower(p))+'</b>'}),
    el('button',{type:'button',class:'btn btn-or',style:{minHeight:'40px',fontSize:'1rem',padding:'0 16px'},onclick:()=>{jouer('niveau');const r=regles.heros.auto(etat.profil);if(r.ok)enregistrer(r.next);}},'Formation auto'))),
  el('p',{class:'note',style:{textAlign:'center'}},'Touche un héros pour l’ajouter ou le retirer. Les gardiens et combattants se placent devant.'),
  el('div',{class:'defile'},el('div',{class:'grille h4'},...trier(regles.invocation.heroes.filter(h=>p.owned[h.id])).map(h=>carteHeros(h,{sur:()=>{jouer('tap');basculer(h.id);}}))))
 );
}
function basculer(id){
 const r=regles.heros.toggle(etat.profil,id);
 if(!r.ok){toast(r.error,{type:'erreur'});return;}
 enregistrer(r.next);jouer(r.next.team.includes(id)?'ouvrir':'tap');
}

/* ---------------- Fiche ---------------- */
function afficherFiche(id,entree){
 ficheOuverte=id;
 const p=etat.profil,h=herosParId(id),s=regles.heros.stats(id,p),r=RARETES[h.rarity],e=ELEMENTS[h.element]||ELEMENTS.Terre;
 const ancienne=$('#ecran-heros .fiche');
 const contenu=ongletFiche==='equipement'?panneauEquipement(id):panneauApercu(id,s);
 const fiche=el('div',{class:'fiche',style:{'--el':e.css}},
  el('div',{class:'entete'},el('button',{type:'button',class:'btn-rond','aria-label':'Fermer la fiche',html:icone('retour'),onclick:()=>{jouer('tap');ficheOuverte=null;fiche.remove();}}),
   el('div',{class:'ressources'},el('span',{class:'ressource','data-ressource':'coins',html:icone('piece')+`<span data-valeur="${p.coins}">${nombre(p.coins)}</span>`}))),
  el('div',{class:'scene-heros'},el('span',{class:'halo'}),el('span',{class:'cercle-runes'}),el('span',{class:'socle'}),el('img',{src:IMAGES_HEROS(id),alt:''})),
  el('div',{class:'infos'},
   el('h3',{class:'titre-or'},h.name),
   el('div',{class:'badges'},
    el('span',{class:'badge',style:{'--c':r.css,color:r.css}},h.rarity+' ',el('span',{html:etoiles(s.rank)})),
    el('span',{class:'badge',html:iconeRole(h.role)+h.role}),
    el('span',{class:'badge',style:{'--c':e.css,color:e.css},html:iconeElement(h.element)+h.element}),
    el('span',{class:'badge'},'Niv. '+s.level+' / '+regles.heros.maxLevel)),
   onglets([['apercu','Aperçu'],['equipement','Équipement']],ongletFiche,o=>{ongletFiche=o;afficherFiche(id,false);}),
   contenu)
 );
 if(ancienne){const haut=ancienne.scrollTop;ancienne.replaceWith(fiche);fiche.scrollTop=haut;}else $('#ecran-heros').append(fiche);
 if(entree){fiche.animate([{opacity:0},{opacity:1}],{duration:220});fiche.querySelector('.scene-heros img').animate([{scale:'.2',translate:'0 60px'},{scale:'1.12',translate:'0 0',offset:.7},{scale:'1'}],{duration:520,easing:'cubic-bezier(.2,.9,.3,1.3)'});}
}
function panneauApercu(id,s){
 const p=etat.profil,cout=s.level<regles.heros.maxLevel?regles.heros.levelCost(id,p):null,doublons=(p.owned[id]||1)-1,dansEquipe=p.team.includes(id);
 return el('div',{},
  el('div',{class:'stats'},...[['PV',s.hp],['ATQ',s.atk],['DÉF',s.def],['VIT',s.spd]].map(([n,v])=>el('div',{class:'stat'},el('small',{},n),el('b',{'data-stat':n},nombre(v))))),
  el('p',{class:'competence'},el('b',{},'Ultime · '+s.active[0]),s.active[1]),
  el('p',{class:'competence'},el('b',{},'Passif · '+s.passive[0]),s.passive[1]),
  el('button',{type:'button',class:'btn btn-or large','data-action':'niveau',disabled:cout===null||null,onclick:()=>ameliorer(id)},cout===null?'Niveau maximum':el('span',{class:'prix',html:`Niveau +1 <small>${icone('piece')} ${nombre(cout)}</small>`})),
  el('div',{class:'ligne-actions'},
   el('button',{type:'button',class:'btn btn-laque',disabled:!doublons||s.rank>=regles.heros.maxRank||null,onclick:()=>promouvoir(id)},s.rank>=regles.heros.maxRank?'Rang max.':el('span',{class:'empile'},'Rang +1',el('small',{},doublons?doublons+' doublon'+(doublons>1?'s':''):'Doublon requis'))),
   el('button',{type:'button',class:'btn btn-laque',onclick:()=>basculer(id)},dansEquipe?'Retirer':'Dans l’équipe')));
}
function panneauEquipement(id){
 const p=etat.profil,eq=p.equipped[id]||{},sys=regles.equipement;
 const total=equipmentBonuses(p,id);
 return el('div',{},
  el('div',{class:'equipements'},...Object.entries(sys.slots).map(([slot,nom])=>{
   const item=eq[slot]&&sys.get(eq[slot]);
   return el('div',{class:'slot-eq'},
    item?carteObjet(item,{niveau:p.forgeLevels[item.id]||0,sur:()=>choisirObjet(id,slot)}):el('button',{type:'button',class:'carte-o vide','aria-label':'Équiper : '+nom,onclick:()=>choisirObjet(id,slot)},el('span',{class:'fond'}),el('span',{class:'plus'},'+')),
    nom,el('small',{},item?texteBonus(forgedBonus(item,p)):''));
  })),
  el('p',{class:'total-bonus'},Object.values(total).some(v=>v)?'Bonus d’équipement : '+texteBonus(Object.fromEntries(Object.entries(total).filter(([,v])=>v))):'Aucun équipement : touche un emplacement pour équiper ce héros.'),
  el('div',{class:'ligne-actions'},el('button',{type:'button',class:'btn btn-laque',onclick:()=>{jouer('tap');allerA('sac');}},'Sac et forge')));
}
function choisirObjet(heroId,slot){
 jouer('tap');
 const p=etat.profil,sys=regles.equipement,actuel=p.equipped[heroId]?.[slot]&&sys.get(p.equipped[heroId][slot]);
 const base=actuel?forgedBonus(actuel,p):{};
 const candidats=sys.catalog.filter(i=>i.slot===slot&&p.inventory[i.id]&&(sys.available(p,i.id)>0||i.id===actuel?.id)).sort((a,b)=>ORDRE[a.rarity]-ORDRE[b.rarity]);
 const ligne=item=>{
  const b=forgedBonus(item,p),deltas=Object.keys({...b,...base}).map(k=>{const d=(b[k]||0)-(base[k]||0);return d?el('span',{class:'delta'+(d<0?' moins':'')},NOMS_STATS[k]+' '+(d>0?'+':'')+nombre(d)+' '):null;});
  const equipe=item.id===actuel?.id;
  return el('div',{class:'ligne-objet parchemin'},carteObjet(item,{niveau:p.forgeLevels[item.id]||0}),
   el('div',{},el('b',{},item.name),el('small',{},texteBonus(b)),equipe?el('small',{},'Équipé'):el('small',{},...deltas)),
   equipe?el('button',{type:'button',class:'btn btn-laque',onclick:()=>{const r=sys.unequip(etat.profil,heroId,slot);if(r.ok){enregistrer(r.next);jouer('tap');fermerFeuille();}}},'Retirer')
   :el('button',{type:'button',class:'btn btn-or',onclick:()=>{const r=sys.equip(etat.profil,heroId,item.id);if(!r.ok){toast(r.error,{type:'erreur'});return;}enregistrer(r.next);jouer('bouclier');fermerFeuille();eclatNiveau('Équipé !');}},'Équiper'));
 };
 ouvrirFeuille(candidats.length?el('div',{class:'choix-objets'},...candidats.map(ligne)):el('p',{class:'note',style:{textAlign:'center',padding:'10px'}},'Aucun objet libre pour cet emplacement. Les donjons et l’Aventure en rapportent.'),{titre:sys.slots[slot]});
}
export function eclatNiveau(texteAffiche='Niveau +1 !'){
 const img=$('#ecran-heros .fiche .scene-heros img');if(!img)return;
 img.animate([{scale:'1',filter:'brightness(1)'},{scale:'1.15 .9',filter:'brightness(2)',offset:.3},{scale:'.95 1.08',offset:.6},{scale:'1',filter:'brightness(1)'}],{duration:620,easing:'ease-out'});
 const scene=$('#ecran-heros .fiche .scene-heros');
 for(let i=0;i<18;i++){const t=el('i',{style:{position:'absolute',left:'50%',bottom:'22%',width:'10px',height:'10px',borderRadius:'2px',background:i%2?'#ffe08a':'#fff',boxShadow:'0 0 10px #ffd36e',pointerEvents:'none'}});scene.append(t);
  const a=Math.random()*Math.PI-Math.PI,d=80+Math.random()*120;
  t.animate([{transform:'translate(-50%,0) scale(1)',opacity:1},{transform:`translate(calc(-50% + ${Math.cos(a)*d}px),${Math.sin(a)*d}px) scale(.2) rotate(${Math.random()*360}deg)`,opacity:0}],{duration:700+Math.random()*300,easing:'cubic-bezier(.2,.8,.3,1)'}).finished.then(()=>t.remove());}
 const texte=el('strong',{class:'titre-or',style:{position:'absolute',top:'44%',left:0,right:0,textAlign:'center',fontSize:'2.2rem',pointerEvents:'none'}},texteAffiche);scene.append(texte);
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
 enregistrer(r.next);jouer('revelationSR');eclatNiveau('Rang +1 !');
}
