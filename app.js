'use strict';
const byId=id=>document.getElementById(id);
const title=byId('title-screen'),village=byId('village'),play=byId('play'),full=byId('fullscreen'),motion=byId('motion'),status=byId('status');
function showVillage(open){title.hidden=open;village.hidden=!open;(open?byId('village-title'):play).focus();}
play.addEventListener('click',()=>showVillage(true));
byId('back').addEventListener('click',()=>showVillage(false));
document.querySelectorAll('[data-dialog]').forEach(button=>button.addEventListener('click',()=>{const dialog=byId(button.dataset.dialog);if(dialog instanceof HTMLDialogElement&&!dialog.open)dialog.showModal();}));
function syncFullscreen(){const active=Boolean(document.fullscreenElement);full.setAttribute('aria-pressed',String(active));full.setAttribute('aria-label',active?'Quitter le plein écran':'Activer le plein écran');}
full.disabled=!document.fullscreenEnabled||typeof document.documentElement.requestFullscreen!=='function';
full.addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{status.textContent='Plein écran indisponible sur ce navigateur.';}finally{syncFullscreen();}});
document.addEventListener('fullscreenchange',syncFullscreen);syncFullscreen();
try{motion.checked=localStorage.getItem('dl.reduceMotion')==='true';}catch{}
function applyMotion(){document.documentElement.classList.toggle('reduce-motion',motion.checked);}
motion.addEventListener('change',()=>{applyMotion();try{localStorage.setItem('dl.reduceMotion',String(motion.checked));}catch{}});applyMotion();
for(const [selector,name] of [['.landscape','title-background'],['.logo','title-logo'],['.heroes','title-heroes']]){
const image=new Image();image.onload=()=>document.querySelector(selector).classList.add('has-art');image.src='assets/ui/'+name+'.webp';
}
