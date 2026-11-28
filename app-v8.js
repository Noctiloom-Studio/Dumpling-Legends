'use strict';
const KEY='dumpling-legends.profile.v1';
const engine=createSummonEngine();
function loadProfile(){try{return engine.normalize(JSON.parse(localStorage.getItem(KEY)));}catch{return engine.normalize(null);}}
let profile=loadProfile();
const $=id=>document.getElementById(id);
function updateHUD(){$('player-name').textContent=profile.name;$('level').textContent=profile.level;$('coins').textContent=profile.coins.toLocaleString('fr-FR');$('gems').textContent=profile.gems.toLocaleString('fr-FR');}
function save(){try{localStorage.setItem(KEY,JSON.stringify(profile));return true;}catch{return false;}}
function showScreen(which){$('gacha-screen').hidden=true;const village=which==='village';$('title-screen').hidden=village;$('village-screen').hidden=!village;document.title=village?'Village — Dumpling Legends':'Dumpling Legends';(village?$('village-heading'):$('play')).focus({preventScroll:true});}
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

const gachaScreen=$('gacha-screen');
const byHero=id=>engine.heroes.find(h=>h.id===id);
const num=n=>n.toLocaleString('fr-FR');
function sprite(hero){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 64 64');svg.setAttribute('aria-hidden','true');svg.setAttribute('shape-rendering','crispEdges');const add=(tag,attrs)=>{const el=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);svg.append(el);};add('ellipse',{cx:32,cy:56,rx:23,ry:4,fill:'#130c21',opacity:'.6'});add('path',{d:'M32 5 38 12 48 15 55 25 57 43 50 53 14 53 7 43 9 25 16 15 26 12Z',fill:hero.color,stroke:'#3d294e','stroke-width':3});add('path',{d:'M10 43H54L49 51H15Z',fill:hero.accent});add('path',{d:'M22 30h5v7h-5zm15 0h5v7h-5zm-9 13h8v2h-8z',fill:'#39253e'});const gear={shield:'M4 28 17 25 20 40 12 50 4 43Z',leaf:'M30 7 45 2 43 13 32 19 25 14Z',mask:'M12 27H52V32H12ZM13 40H51V48H13Z',bow:'M50 10 59 20 60 41 50 54 46 50 54 40 54 22 46 14Z',hat:'M11 20 26 15 33 0 40 15 53 20 53 24H11Z',sword:'M48 4 54 2 57 8 45 31 40 27ZM37 24 48 32 45 36 34 28Z'};add('path',{d:gear[hero.gear],fill:hero.accent,stroke:'#3d294e','stroke-width':2});return svg;}
function card(hero,opts={}){const article=document.createElement('article');article.className='hero-card rarity-'+hero.rarity.toLowerCase();if(opts.locked)article.classList.add('locked-hero');const rarity=document.createElement('span');rarity.className='hero-rarity';rarity.textContent=hero.rarity;article.append(rarity,sprite(hero));const name=document.createElement('strong');name.textContent=opts.locked?'Non découvert':hero.name;article.append(name);const info=document.createElement('small');info.textContent=opts.locked?'À invoquer':hero.role+' · '+hero.element;article.append(info);if(opts.count){const count=document.createElement('small');count.textContent='Possédés : '+opts.count;article.append(count);}if(opts.isNew){const tag=document.createElement('span');tag.className='new-hero';tag.textContent='Nouveau';article.append(tag);}return article;}
function day(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function updateGacha(){updateHUD();$('gacha-gems').textContent=num(profile.gems);$('summon-one').disabled=profile.gems<engine.cost;$('summon-ten').disabled=profile.gems<engine.cost*10;$('daily-claim').disabled=profile.daily>=day();$('daily-claim').textContent=profile.daily>=day()?'Récompense quotidienne récupérée':'Récompense quotidienne · 300 cristaux';}
function persistNext(next){const old=profile;profile=next;if(!save()){profile=old;return false;}return true;}
function openGacha(view){if(dialog.open)dialog.close();$('title-screen').hidden=true;$('village-screen').hidden=true;gachaScreen.hidden=false;for(const name of ['summon','result','collection'])$(name+'-view').hidden=name!==view;$('gacha-heading').textContent=view==='collection'?'Mes héros':view==='result'?'Résultats':'Invocation';document.title=$('gacha-heading').textContent+' — Dumpling Legends';$('gacha-status').textContent='';updateGacha();if(view==='collection'){const grid=$('collection-grid');grid.replaceChildren();const count=engine.heroes.filter(h=>profile.owned[h.id]).length;$('collection-count').textContent=count+' / '+engine.heroes.length+' héros découverts';for(const hero of engine.heroes)grid.append(card(hero,{locked:!profile.owned[hero.id],count:profile.owned[hero.id]}));}$('gacha-heading').focus({preventScroll:true});}
let busy=false;
function doSummon(count){if(busy)return;busy=true;try{const result=engine.summon(profile,count);if(!result.ok){$('gacha-status').textContent=result.error;return;}if(!persistNext(result.next)){$('gacha-status').textContent='Sauvegarde indisponible : aucun cristal dépensé.';return;}const grid=$('result-grid');grid.replaceChildren();for(const [i,item] of result.results.entries()){const element=card(byHero(item.id),{isNew:item.isNew});element.classList.add('reveal');element.style.setProperty('--delay',Math.min(i*65,600)+'ms');grid.append(element);}$('result-summary').textContent=result.results.filter(r=>r.isNew).length+' nouveau(x) héros · '+count+' invocation(s)';openGacha('result');}finally{busy=false;updateGacha();}}
function claimDaily(){const r=engine.claim(profile,day());if(!r.ok){$('gacha-status').textContent=r.error;return;}if(!persistNext(r.next)){$('gacha-status').textContent='Sauvegarde indisponible : récompense non récupérée.';return;}updateGacha();$('gacha-status').textContent='300 cristaux reçus.';}
const oldDialog=openDialog;openDialog=function(kind,label){if(kind==='summon')return openGacha('summon');if(kind==='heroes')return openGacha('collection');oldDialog(kind,label);if(kind==='rewards'){$('dialog-body').textContent='300 cristaux gratuits par jour, disponibles depuis l’écran d’invocation.';menuActions.hidden=false;const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent='Accéder aux invocations';b.addEventListener('click',()=>openGacha('summon'));menuActions.append(b);}};
for(const hero of engine.heroes.filter(h=>h.rarity==='SSR'))$('banner-heroes').append(card(hero));
$('gacha-back').addEventListener('click',()=>showScreen('village'));
$('summon-one').addEventListener('click',()=>doSummon(1));$('summon-ten').addEventListener('click',()=>doSummon(10));$('daily-claim').addEventListener('click',claimDaily);
$('rates-button').addEventListener('click',()=>{if(!$('gacha-rates').open)$('gacha-rates').showModal();});
for(const id of ['open-collection','result-collection'])$(id).addEventListener('click',()=>openGacha('collection'));
for(const id of ['result-back','collection-summon'])$(id).addEventListener('click',()=>openGacha('summon'));
