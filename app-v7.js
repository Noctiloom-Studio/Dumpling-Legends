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
$('play').addEventListener('click',()=>{if(!isFullscreen()&&!isStandalone()&&!attemptedFullscreen){attemptedFullscreen=true;enterFullscreen();}updateHUD();showScreen('village');});
document.querySelectorAll('[data-dialog]').forEach(button=>button.addEventListener('click',()=>openDialog(button.dataset.dialog,button.dataset.label||button.textContent.trim())));
$('close-dialog').addEventListener('click',()=>dialog.close());
$('back-title').addEventListener('click',()=>{dialog.close();showScreen('title');});
$('profile-form').addEventListener('submit',e=>{e.preventDefault();const name=$('name-input').value.trim().slice(0,20);if(!name){$('notice').textContent='Choisis un nom non vide.';return;}profile.name=name;updateHUD();$('notice').textContent=save()?'Profil enregistré.':'Profil modifié pour cette session seulement : stockage indisponible.';});
updateHUD();



// Fullscreen: preserve game navigation even if the embedded browser blocks the request.
const root=document.documentElement;
const fullButtons=[...document.querySelectorAll('.fullscreen-toggle')];
let attemptedFullscreen=false,fullscreenTimer;
function isFullscreen(){return Boolean(document.fullscreenElement||document.webkitFullscreenElement);}
function isStandalone(){return Boolean(window.matchMedia('(display-mode: standalone)').matches||window.matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true);}
function fullscreenNotice(message){const notice=$('fullscreen-notice');notice.textContent=message;notice.hidden=false;clearTimeout(fullscreenTimer);fullscreenTimer=setTimeout(()=>{notice.hidden=true;},7500);}
function unavailable(){fullscreenNotice('Plein écran bloqué par le navigateur. Ouvre le jeu dans Chrome ou ajoute-le à ton écran d’accueil.');}
function syncFullscreen(){const active=isFullscreen();for(const button of fullButtons){if(!button.closest('.village-v7'))button.textContent=active?'↙':'⛶';button.setAttribute('aria-pressed',String(active));button.setAttribute('aria-label',active?'Quitter le plein écran':'Plein écran');button.title=button.getAttribute('aria-label');}}
function enterFullscreen(){if(isFullscreen()||isStandalone())return;try{const request=root.requestFullscreen||root.webkitRequestFullscreen;if(!request){unavailable();return;}const pending=request.call(root);if(pending&&typeof pending.catch==='function')pending.catch(unavailable);}catch{unavailable();}}
function exitFullscreen(){try{const exit=document.exitFullscreen||document.webkitExitFullscreen;if(exit){const pending=exit.call(document);if(pending&&typeof pending.catch==='function')pending.catch(()=>fullscreenNotice('Impossible de quitter le plein écran.'));}}catch{fullscreenNotice('Impossible de quitter le plein écran.');}}
for(const button of fullButtons)button.addEventListener('click',()=>{attemptedFullscreen=true;if(isFullscreen())exitFullscreen();else if(isStandalone())fullscreenNotice('Le jeu est déjà ouvert en mode application.');else enterFullscreen();});
document.addEventListener('fullscreenchange',syncFullscreen);
document.addEventListener('webkitfullscreenchange',syncFullscreen);
document.addEventListener('fullscreenerror',unavailable);
syncFullscreen();

const panelText={messages:'Aucun message pour le moment.',rewards:'Les récompenses quotidiennes seront disponibles avec le système de progression.',events:'Aucun événement actif pour le moment.',quests:'Le journal de missions est en préparation.',campaign:'La carte de campagne sera intégrée au prochain lot de développement.',dungeons:'Les donjons seront accessibles après leur intégration.',arena:'Les combats d’arène ne sont pas encore disponibles.',raid:'Les raids de boss sont en préparation.',heroes:'La collection des héros et la composition d’équipe seront intégrées au prochain lot.',summon:'Les bannières et invocations sont en préparation. Aucun cristal ne sera dépensé.',inventory:'Aucun objet disponible. Le système d’équipement est en préparation.'};
const menuActions=$('village-dialog-actions');
const villageDialog=openDialog;
openDialog=function(kind,label){villageDialog(kind,label);if(panelText[kind])$('dialog-body').textContent=panelText[kind];menuActions.replaceChildren();menuActions.hidden=kind!=='menu';if(kind==='menu'){for(const [type,name] of [['account','Profil'],['settings','Paramètres'],['news','Nouveautés'],['quests','Missions']]){const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=name;b.addEventListener('click',()=>openDialog(type,name));menuActions.append(b);}}};
$('village-home').addEventListener('click',()=>{if(dialog.open)dialog.close();$('village-heading').focus({preventScroll:true});});
