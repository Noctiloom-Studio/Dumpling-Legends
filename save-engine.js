'use strict';
function normalizePreferences(p){
 const s=p.preferences||{};
 return {preferences:{mode:s.mode==='manual'?'manual':'auto',speed:[1,2,4].includes(s.speed)?s.speed:1,motion:s.motion===true,fullscreen:s.fullscreen!==false}};
}
function createSaveTools(normalize){
 const format='dumpling-legends-save',version=1,maxLength=1048576;
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 function same(a,b){if(a===b)return true;if(Array.isArray(a))return Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>same(v,b[i]));if(!object(a)||!object(b))return false;return Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));}
 function subset(a,b){if(a===b)return true;if(Array.isArray(a))return same(a,b);if(!object(a)||!object(b))return false;return Object.keys(a).every(k=>Object.hasOwn(b,k)&&subset(a[k],b[k]));}
 function encode(p){return JSON.stringify({format,version,exportedAt:new Date().toISOString(),profile:normalize(p)},null,2);}
 function decode(text){try{
  if(typeof text!=='string'||text.length>maxLength)throw Error('Fichier trop volumineux ou illisible.');
  const raw=JSON.parse(text);if(!object(raw))throw Error('Fichier de sauvegarde invalide.');
  const wrapped=Object.hasOwn(raw,'format')||Object.hasOwn(raw,'version')||Object.hasOwn(raw,'profile');
  if(wrapped&&(raw.format!==format||raw.version!==version||!object(raw.profile)))throw Error('Format ou version de sauvegarde incompatible.');
  const p=wrapped?raw.profile:raw;
  if(typeof p.name!=='string'||!p.name.trim()||!Number.isSafeInteger(p.level)||p.level<1||!Number.isSafeInteger(p.coins)||p.coins<0||!Number.isSafeInteger(p.gems)||p.gems<0)throw Error('Données essentielles absentes ou invalides.');
  const next=normalize(p);if(!(wrapped?same(p,next):subset(p,next)))throw Error('Données inconnues, incohérentes ou incomplètes. Import annulé pour éviter toute perte.');
  return {ok:true,next};
 }catch(e){return {ok:false,error:e instanceof SyntaxError?'JSON illisible. Aucun changement effectué.':e.message};}}
 function replace(storage,key,backupKey,current,candidate){const checked=decode(JSON.stringify({format,version,profile:candidate}));if(!checked.ok)return checked;try{
  // Le secours est écrit avant toute modification de la progression.
  storage.setItem(backupKey,encode(current));
  storage.setItem(key,JSON.stringify(checked.next));
  return {ok:true,next:checked.next};
 }catch{return {ok:false,error:'Stockage indisponible : la progression actuelle n’a pas été remplacée.'};}}
 return {encode,decode,replace,maxLength};
}
