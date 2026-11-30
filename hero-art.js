'use strict';
// Silhouettes originales des douze héros, indépendantes du moteur et de la sauvegarde.
const DUMPLING_ART=Object.freeze({
  "bao": {
    "name": "Bao le Brave",
    "body": "#f8dcb3",
    "shade": "#c18d65",
    "cloth": "#9e513f",
    "light": "#ffe1a0",
    "shape": "M18 29H23V22H33V17H42V22H52V29H58V42H61V58H57V65H14V61H10V44H14V35H18Z",
    "robe": "M19 54H53V66H19Z",
    "weapon": "M8 41H25V61L17 69L8 61Z",
    "inset": "M11 45H22V58L17 63L11 58Z",
    "head": "M18 27H24V22H33V18H42V22H51V27H45V25H25V27Z",
    "face": "M31 43H35V49H31ZM43 43H47V49H43ZM36 53H43V55H36Z"
  },
  "miso": {
    "name": "Miso",
    "body": "#e0edb7",
    "shade": "#96b67c",
    "cloth": "#47866c",
    "light": "#f5e49a",
    "shape": "M16 40H20V31H26V25H35V21H44V25H52V31H58V40H62V55H58V63H18V60H12V48H16Z",
    "robe": "M18 55H56V65H18Z",
    "weapon": "M50 64H54V29H60V21H56V17H49V21H46V29H50Z",
    "inset": "M49 22H56V27H49Z",
    "head": "M31 24V15H36V9H48V15H43V20H37V24Z",
    "face": "M26 43H34V46H26ZM42 43H50V46H42ZM35 51H42V53H35Z"
  },
  "nori": {
    "name": "Nori",
    "body": "#c9c4e7",
    "shade": "#77759e",
    "cloth": "#39334f",
    "light": "#aa94db",
    "shape": "M16 37H20V27H27V20H43V16H50V23H56V33H62V53H58V63H15V57H10V45H16Z",
    "robe": "M15 49H60V65H15Z",
    "weapon": "M53 51L65 32L70 35L59 56L64 58L60 63L49 55Z",
    "inset": "M56 50L65 36L67 37L59 52Z",
    "head": "M18 27H25V20H43V16H50V23H55V33H48V27H28V33H18Z",
    "face": "M25 42H34V46H25ZM43 42H52V46H43Z"
  },
  "suki": {
    "name": "Suki",
    "body": "#e8eab9",
    "shade": "#aeb777",
    "cloth": "#648858",
    "light": "#f4d184",
    "shape": "M17 39H21V30H28V23H38V19H46V25H54V33H58V45H60V58H53V64H19V59H13V47H17Z",
    "robe": "M20 53H53V65H20Z",
    "weapon": "M57 18H63V23H67V51H63V58H57V53H61V26H57Z",
    "inset": "M56 21H58V55H56ZM46 37H66V39H46ZM64 34H68V42H64Z",
    "head": "M22 30H52V34H22ZM27 29V19H30V14H36V22H32V29Z",
    "face": "M27 42H31V48H27ZM41 42H45V48H41ZM32 53H39V55H32Z"
  },
  "yuzu": {
    "name": "Yuzu",
    "body": "#ffe0a2",
    "shade": "#d7a064",
    "cloth": "#c16839",
    "light": "#ffbd58",
    "shape": "M17 40H22V31H28V27H45V30H54V39H59V56H55V64H19V59H13V48H17Z",
    "robe": "M20 54H55V65H20Z",
    "weapon": "M55 64H59V32H55V24H60V19H65V25H69V33H63V64Z",
    "inset": "M59 25H64V31H59Z",
    "head": "M10 30H63V34H10ZM18 30V25H24V19H29V13H34V7H39V14H45V20H51V26H57V30Z",
    "face": "M27 43H32V49H27ZM43 43H48V49H43ZM35 52H41V55H35Z"
  },
  "mochi": {
    "name": "Mochi",
    "body": "#c8edf4",
    "shade": "#79bdcf",
    "cloth": "#367d9e",
    "light": "#d6f5f2",
    "shape": "M15 37H19V29H28V23H35V16H42V22H49V27H55V35H61V52H57V63H16V58H10V44H15Z",
    "robe": "M16 54H56V66H16Z",
    "weapon": "M48 54L62 13L67 9L70 15L56 56L61 59L58 64L45 59Z",
    "inset": "M54 52L65 16L67 14L67 17L56 53Z",
    "head": "M21 31H53V35H21ZM31 27H38V20H42V26H49V30H31Z",
    "face": "M25 42H31V48H25ZM40 42H46V48H40ZM33 53H41V55H33Z"
  },
  "sakura": {
    "name": "Sakura",
    "body": "#ffdaeb",
    "shade": "#dca3c4",
    "cloth": "#b35a8c",
    "light": "#ffe2a4",
    "shape": "M16 41H20V33H25V26H33V22H44V25H52V31H59V40H63V55H58V64H17V59H11V48H16Z",
    "robe": "M17 55H57V66H17Z",
    "weapon": "M54 66H58V30H54V26H49V19H54V14H61V19H66V26H61V30H58V66Z",
    "inset": "M55 19H60V25H55Z",
    "head": "M23 27H19V22H23V16H29V21H34V27H29V32H23ZM46 26H50V22H55V26H59V31H54V35H49V31H46Z",
    "face": "M25 43H33V46H25ZM42 43H50V46H42ZM35 51H42V53H35Z"
  },
  "raijin": {
    "name": "Raijin",
    "body": "#e4d3ff",
    "shade": "#a494d5",
    "cloth": "#6548a2",
    "light": "#f5cf66",
    "shape": "M15 37H20V28H27V22H34V18H42V22H51V29H57V37H63V55H58V65H17V60H10V44H15Z",
    "robe": "M17 54H58V67H17Z",
    "weapon": "M51 53L59 35H54L65 11H71L66 30H71L60 54L64 58L60 63L47 57Z",
    "inset": "M59 35H64L56 52H54Z",
    "head": "M20 29H25V19H30V10H34V18H41V14H45V7H49V18H54V28H48V24H28V29Z",
    "face": "M25 41H33V44H25ZM43 41H51V44H43ZM33 51H42V54H33Z"
  },
  "kumo": {
    "name": "Kumo",
    "body": "#e5eef5",
    "shade": "#9eb7cd",
    "cloth": "#507e9d",
    "light": "#c8e9f1",
    "shape": "M12 38H17V29H24V22H34V17H45V22H53V28H60V38H65V55H61V64H13V59H8V46H12Z",
    "robe": "M13 54H61V66H13Z",
    "weapon": "M4 35H23V39H27V58L16 70L4 58Z",
    "inset": "M8 40H21V57L16 63L8 57Z",
    "head": "M20 26H29V18H35V13H44V18H50V26H57V31H20Z",
    "face": "M26 42H32V48H26ZM45 42H51V48H45ZM35 53H43V55H35Z"
  },
  "haku": {
    "name": "Haku",
    "body": "#c7efff",
    "shade": "#83c3df",
    "cloth": "#4d77b1",
    "light": "#e4fbff",
    "shape": "M17 40H22V31H28V25H47V29H55V37H60V55H56V64H19V59H13V47H17Z",
    "robe": "M18 55H56V66H18Z",
    "weapon": "M57 65H61V33H66V26H70V16H65V10H59V16H54V26H57Z",
    "inset": "M61 15H65V23H61Z",
    "head": "M14 31H60V35H14ZM21 31V25H27V20H32V14H36V7H41V14H46V20H52V25H57V31Z",
    "face": "M26 43H31V49H26ZM44 43H49V49H44ZM34 53H41V55H34Z"
  },
  "akari": {
    "name": "Akari",
    "body": "#ffe4b9",
    "shade": "#e2a577",
    "cloth": "#a74150",
    "light": "#ffd36b",
    "shape": "M15 39H20V30H26V24H34V20H44V24H52V30H59V40H64V55H59V64H17V59H10V47H15Z",
    "robe": "M16 53H59V67H16Z",
    "weapon": "M56 66H60V33H65V29H70V18H66V12H62V17H58V12H55V18H51V29H56Z",
    "inset": "M57 21H64V27H57Z",
    "head": "M17 30H57V34H17ZM22 30V23H27V18H32V22H36V12H40V6H44V13H48V20H53V30Z",
    "face": "M25 42H32V48H25ZM43 42H50V48H43ZM34 52H42V55H34Z"
  },
  "tsuki": {
    "name": "Tsuki",
    "body": "#f0dafb",
    "shade": "#b2a1d9",
    "cloth": "#524179",
    "light": "#f0d7ff",
    "shape": "M16 39H21V29H28V22H39V18H48V22H56V30H60V39H64V54H59V64H17V59H11V46H16Z",
    "robe": "M17 49H60V66H17Z",
    "weapon": "M53 55L65 44L69 33L73 36L71 47L59 60L62 63L57 67L49 60Z",
    "inset": "M58 54L68 44L71 37L72 39L70 46L60 56Z",
    "head": "M20 30H26V22H39V18H48V22H55V30H48V26H28V30ZM39 9H47V13H43V17H50V21H42V17H39Z",
    "face": "M25 42H33V46H25ZM44 42H52V46H44Z"
  }
});
// Le format SVG extérieur conserve les dimensions et les comportements des interfaces.
const DUMPLING_HD=Object.freeze({
  "bao": "assets/heroes/bao.webp",
  "miso": "assets/heroes/miso.webp",
  "nori": "assets/heroes/nori.webp",
  "suki": "assets/heroes/suki.webp",
  "yuzu": "assets/heroes/yuzu.webp",
  "mochi": "assets/heroes/mochi.webp",
  "sakura": "assets/heroes/sakura.webp",
  "raijin": "assets/heroes/raijin.webp",
  "kumo": "assets/heroes/kumo.webp",
  "haku": "assets/heroes/haku.webp",
  "akari": "assets/heroes/akari.webp",
  "tsuki": "assets/heroes/tsuki.webp"
});
function attachDumplingHD(svg,hero){
  const src=Object.prototype.hasOwnProperty.call(DUMPLING_HD,hero.id)?DUMPLING_HD[hero.id]:null;
  if(!src)return;
  const ns=svg.namespaceURI, fallback=document.createElementNS(ns,'g');
  fallback.setAttribute('data-art-fallback','');
  while(svg.firstChild)fallback.append(svg.firstChild);
  svg.append(fallback);
  const image=document.createElementNS(ns,'image');
  image.setAttribute('width','76');image.setAttribute('height','76');
  image.setAttribute('preserveAspectRatio','xMidYMid meet');
  image.setAttribute('visibility','hidden');
  image.addEventListener('load',()=>{
    fallback.setAttribute('visibility','hidden');
    image.removeAttribute('visibility');
    svg.setAttribute('data-hd-ready','true');
  },{once:true});
  image.addEventListener('error',()=>{image.remove();svg.setAttribute('data-hd-ready','false');},{once:true});
  svg.append(image);
  image.setAttribute('href',src);
}
function createDumplingPortrait(hero){
  const d=Object.prototype.hasOwnProperty.call(DUMPLING_ART,hero.id)?DUMPLING_ART[hero.id]:null;
  if(!d)return null;
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 76 76');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('shape-rendering','crispEdges');
  svg.setAttribute('data-hero-art',hero.id);
  const add=(tag,attrs)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);svg.append(e);};
  const outline='#35243e';
  const path=(d,fill,stroke,width=2)=>{const a={d,fill};if(stroke){a.stroke=stroke;a['stroke-width']=width;a['stroke-linejoin']='miter';}add('path',a);};
  add('ellipse',{cx:38,cy:69,rx:25,ry:4,fill:'#130c21',opacity:'.6'});
  path(d.shape,d.shade,outline,3);
  path(d.shape,d.body);
  path('M17 47H21V56H28V60H52V63H20V59H15V49Z',d.shade);
  path('M22 33H26V29H31V32H27V36H22Z','#fff2d6');
  path(d.robe,d.cloth,outline);
  path('M23 59H51V62H23ZM34 57H42V64H34Z',d.light);
  path(d.head,d.cloth,outline);
  path(d.face,outline);
  if(hero.id!=='nori'&&hero.id!=='tsuki'){
    path('M23 50H28V53H23ZM47 50H52V53H47Z',d.shade);
  }
  path(d.weapon,d.cloth,outline);
  path(d.inset,d.light);
  if(hero.rarity==='SSR'){
    path('M5 15H7V12H9V15H12V17H9V20H7V17H5ZM62 5H64V2H66V5H69V7H66V10H64V7H62Z',d.light);
  }
  attachDumplingHD(svg,hero);
  return svg;
}
