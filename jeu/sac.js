// Sac et forge : objets par emplacement, détail, porteurs, amélioration à la forge.
import {declarerScene,allerA,$,el,nombre,toast,etat,regles,enregistrer,herosParId,IMAGES_HEROS,ecouter} from './noyau.js';
import {jouer,jouerMusique} from './audio.js';
import {icone} from './icones.js';
import {navBas,majBarreHaut,barreHaut} from './hud.js';
import {carteObjet,onglets,ouvrirFeuille,fermerFeuille,feuilleOuverte,texteBonus,NOMS_STATS} from './ui.js';

const ORDRE={SSR:0,SR:1,R:2};
let filtre='tout',desabonner=[],detail=null;

declarerScene('sac',{
 async entrer({objet}={}){
  jouerMusique('village');detail=null;
  $('#ecran-sac').hidden=false;dessiner();
  if(objet)ouvrirDetail(objet);
  desabonner.push(ecouter('profil',()=>{majBarreHaut();dessiner();if(detail&&feuilleOuverte())ouvrirDetail(detail,false);}));
 },
 async sortir(){for(const d of desabonner)d();desabonner=[];fermerFeuille(true);const e=$('#ecran-sac');e.hidden=true;e.replaceChildren();}
});

function porteurs(id){const p=etat.profil;return Object.entries(p.equipped).filter(([,s])=>Object.values(s).includes(id)).map(([h])=>h);}
function dessiner(){
 const p=etat.profil,sys=regles.equipement;
 const items=sys.catalog.filter(i=>p.inventory[i.id]&&(filtre==='tout'||i.slot===filtre)).sort((a,b)=>ORDRE[a.rarity]-ORDRE[b.rarity]||(p.forgeLevels[b.id]||0)-(p.forgeLevels[a.id]||0));
 const total=Object.values(p.inventory).reduce((a,b)=>a+b,0);
 const ameliorables=sys.catalog.filter(i=>regles.forge.quote(p,i.id)?.can).length;
 $('#ecran-sac').replaceChildren(
  barreHaut(),
  el('div',{class:'zone',style:{top:'calc(70px + var(--haut))'}},
   el('h2',{class:'titre-or',style:{margin:'0',textAlign:'center',fontSize:'1.6rem'}},'Sac et forge'),
   onglets([['tout','Tout'],['weapon','Armes'],['armor','Armures'],['accessory','Accessoires']],filtre,f=>{filtre=f;dessiner();}),
   el('p',{class:'note',style:{textAlign:'center'}},`${total} objet${total>1?'s':''} · `,ameliorables?el('b',{style:{color:'#9cf58a'}},ameliorables+' amélioration'+(ameliorables>1?'s':'')+' possible'+(ameliorables>1?'s':'')):'Les donjons rapportent armes, armures et accessoires.'),
   el('div',{class:'defile'},items.length?el('div',{class:'grille objets'},...items.map(i=>{
    const libres=sys.available(p,i.id),c=carteObjet(i,{quantite:p.inventory[i.id],niveau:p.forgeLevels[i.id]||0,sur:()=>{jouer('tap');ouvrirDetail(i.id);}});
    if(regles.forge.quote(p,i.id)?.can)c.append(el('i',{class:'pastille','aria-hidden':'true'}));
    if(libres<p.inventory[i.id])c.classList.add('porte');
    return c;
   })):el('p',{class:'note',style:{textAlign:'center',marginTop:'30px'}},'Rien ici pour l’instant.'))
  ),
  navBas('sac')
 );
}
function ouvrirDetail(id,anime=true){
 detail=id;
 const p=etat.profil,sys=regles.equipement,item=sys.get(id),q=regles.forge.quote(p,id);if(!item||!q)return;
 const qui=porteurs(id);
 const ligneStats=b=>el('div',{},...Object.entries(b).map(([k,v])=>el('span',{},NOMS_STATS[k]+' '+nombre(v))));
 const corps=el('div',{class:'detail-objet'},
  carteObjet(item,{niveau:q.level,quantite:p.inventory[id]}),
  el('h3',{class:'titre-or'},item.name+(q.level?' +'+q.level:'')),
  el('p',{class:'note'},item.rarity+' · '+sys.slots[item.slot]+' · '+sys.available(p,id)+' libre'+(sys.available(p,id)>1?'s':'')+' sur '+p.inventory[id]),
  el('div',{class:'niveaux-forge','aria-label':'Niveau de forge '+q.level+' sur 5'},...Array.from({length:5},(_,i)=>el('i',{class:i<q.level?'ok':''}))),
  q.level<5?el('div',{class:'comparaison parchemin'},ligneStats(q.current),el('span',{class:'fleche'},'➜'),el('div',{class:'apres'},...Object.entries(q.next).map(([k,v])=>el('span',{},NOMS_STATS[k]+' '+nombre(v))))):el('div',{class:'comparaison parchemin'},ligneStats(q.current),el('span',{class:'fleche'},'★'),el('div',{class:'apres'},'Forge maximale')),
  qui.length?el('div',{class:'porteurs'},'Porté par ',...qui.map(h=>el('img',{src:IMAGES_HEROS(h),alt:herosParId(h).name,title:herosParId(h).name}))):el('p',{class:'note'},'Personne ne porte cet objet : équipe-le depuis la fiche d’un héros.'),
  q.level<5?el('button',{type:'button',class:'btn btn-or large','data-action':'forger',disabled:!q.can||null,onclick:()=>forger(id)},
   el('span',{class:'prix',html:`Forger +${q.level+1} <small>${icone('piece')} ${nombre(q.coins)}</small>`+(q.copies?` <small>+${q.copies} exemplaire</small>`:'')})):null,
  q.level<5&&!q.can?el('p',{class:'note erreur'},p.coins<q.coins?'Pièces insuffisantes.':q.copies>q.spare?'Il faut un exemplaire libre en plus pour ce palier.':''):null
 );
 if(anime||!feuilleOuverte())ouvrirFeuille(corps,{titre:'Forge'});
 else{const c=$('#ui .feuille-m .corps');c?.replaceChildren(corps);}
}
function forger(id){
 const r=regles.forge.upgrade(etat.profil,id);
 if(!r.ok){toast(r.error,{type:'erreur'});return;}
 enregistrer(r.next);jouer('coupLourd');setTimeout(()=>jouer('niveau'),180);
 const carte=$('#ui .feuille-m .detail-objet .carte-o');
 if(carte){
  carte.animate([{scale:1,filter:'brightness(1)'},{scale:1.25,filter:'brightness(2.4)',offset:.25},{scale:.95,offset:.55},{scale:1,filter:'brightness(1)'}],{duration:650,easing:'ease-out'});
  const boite=carte.parentElement;
  for(let i=0;i<22;i++){const t=el('i',{style:{position:'absolute',left:'50%',top:'60px',width:'8px',height:'8px',borderRadius:'2px',background:i%3?'#ffb347':'#fff6c8',boxShadow:'0 0 8px #ff9a3d',pointerEvents:'none'}});boite.append(t);
   const a=Math.random()*Math.PI*2,d=60+Math.random()*90;t.animate([{transform:'translate(-50%,0)',opacity:1},{transform:`translate(calc(-50% + ${Math.cos(a)*d}px),${Math.sin(a)*d+40}px) rotate(${Math.random()*360}deg) scale(.3)`,opacity:0}],{duration:600+Math.random()*300,easing:'cubic-bezier(.2,.8,.3,1)'}).finished.then(()=>t.remove());}
 }
 toast(regles.equipement.get(id).name+' atteint +'+(r.next.forgeLevels[id])+' !');
}
