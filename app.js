'use strict';
const KEY='dumpling-legends.profile.v1';
const defaults={name:'Invocateur',level:1,coins:1000,gems:300};
function loadProfile(){try{const p=JSON.parse(localStorage.getItem(KEY));if(!p||typeof p.name!=='string')return {...defaults};return {name:p.name.trim().slice(0,20)||defaults.name,level:1,coins:1000,gems:300};}catch{return {...defaults};}}
let profile=loadProfile();
const $=id=>document.getElementById(id);
function updateHUD(){$('player-name').textContent=profile.name;$('level').textContent=profile.level;$('coins').textContent=profile.coins.toLocaleString('fr-FR');$('gems').textContent=profile.gems.toLocaleString('fr-FR');}
function save(){try{localStorage.setItem(KEY,JSON.stringify(profile));return true;}catch{return false;}}
function showScreen(which){const village=which==='village';$('title-screen').hidden=village;$('village-screen').hidden=!village;document.title=village?'Village — Dumpling Legends':'Dumpling Legends';(village?$('village-heading'):$('play')).focus({preventScroll:true});}
const dialog=$('dialog');
function openDialog(kind,label){$('dialog-title').textContent=label;$('profile-form').hidden=kind!=='account';$('back-title').hidden=kind!=='menu';$('notice').textContent='';const messages={news:'Version 0.1.0 — prototype : écran titre et village principal. Les autres activités seront intégrées progressivement.',account:'Ton profil est conservé sur cet appareil. Aucun compte en ligne n’est encore nécessaire.',settings:'Les paramètres supplémentaires seront disponibles dans une prochaine version.',menu:'Prototype de développement. Les activités non disponibles sont signalées.',locked:'Cet espace est en cours de développement. Aucune ressource ne sera consommée.'};$('dialog-body').textContent=messages[kind]||messages.locked;if(kind==='account')$('name-input').value=profile.name;if(!dialog.open)dialog.showModal();}
$('play').addEventListener('click',()=>{updateHUD();showScreen('village');});
document.querySelectorAll('[data-dialog]').forEach(button=>button.addEventListener('click',()=>openDialog(button.dataset.dialog,button.dataset.label||button.textContent.trim())));
$('close-dialog').addEventListener('click',()=>dialog.close());
$('back-title').addEventListener('click',()=>{dialog.close();showScreen('title');});
$('profile-form').addEventListener('submit',e=>{e.preventDefault();const name=$('name-input').value.trim().slice(0,20);if(!name){$('notice').textContent='Choisis un nom non vide.';return;}profile.name=name;updateHUD();$('notice').textContent=save()?'Profil enregistré.':'Profil modifié pour cette session seulement : stockage indisponible.';});
updateHUD();

// Affiche la maquette uniquement quand elle est effectivement décodée.
const fullTitle=$('title-full');
if(fullTitle){
  const screen=$('title-screen'),stage=fullTitle.closest('.title-stage');
  function fitTitle(){
    if(!screen.classList.contains('has-full-art')||screen.hidden)return;
    const style=getComputedStyle(screen);
    const width=screen.clientWidth-parseFloat(style.paddingLeft||0)-parseFloat(style.paddingRight||0);
    const height=screen.clientHeight-parseFloat(style.paddingTop||0)-parseFloat(style.paddingBottom||0);
    if(width<=0||height<=0)return;
    const ratio=fullTitle.naturalWidth/fullTitle.naturalHeight;
    const fittedWidth=Math.min(width,height*ratio);
    stage.style.width=fittedWidth+'px';
    stage.style.height=(fittedWidth/ratio)+'px';
  }
  function activateFullTitle(){
    if(!fullTitle.complete||!fullTitle.naturalWidth||!fullTitle.naturalHeight)return;
    if(!screen.classList.contains('has-full-art')){
      stage.append(screen.querySelector('.title-head'),screen.querySelector('.title-actions'));
      fullTitle.hidden=false;
      screen.classList.add('has-full-art');
    }
    fitTitle();
  }
  fullTitle.addEventListener('load',activateFullTitle);
  window.addEventListener('resize',fitTitle);
  if(typeof ResizeObserver==='function')new ResizeObserver(fitTitle).observe(screen);
  $('back-title').addEventListener('click',fitTitle);
  activateFullTitle();
}
