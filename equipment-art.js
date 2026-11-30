'use strict';
// Icônes originales, indépendantes du catalogue de jeu et de la sauvegarde.
const EQUIPMENT_ART=Object.freeze({
  "bamboo-blade": [
    "#76994d",
    "#c0db83",
    "#81513e",
    "M38 5H43V12L22 36L16 30ZM12 29L23 40L20 43L9 32ZM12 36L16 40L8 49L4 45Z",
    "M38 10H40L20 32L18 30ZM31 17L34 20L31 23L28 20ZM23 25L26 28L23 31L20 28Z",
    "M8 42L12 46L8 50L4 46Z"
  ],
  "linen-robe": [
    "#c5aa83",
    "#f5dfb8",
    "#94745d",
    "M17 8L25 13L33 8L45 17L39 29L35 25V47H15V25L11 29L5 17Z",
    "M17 12L25 17L32 12L35 15L19 30V42H17ZM18 32H34V36H18Z",
    "M20 33H32V35H20Z"
  ],
  "jade-charm": [
    "#519d7e",
    "#b5efb7",
    "#d5a96b",
    "M22 4H29V8H33V14H39V35L33 43H17L11 35V14H17V8H22Z",
    "M20 15H30L35 20V32L30 37H20L15 32V20ZM22 21H28V31H22Z",
    "M23 4H28V11H23ZM20 43H30V48H27V51H23V48H20Z"
  ],
  "iron-blade": [
    "#7e94a9",
    "#e2e8ef",
    "#b78c5d",
    "M41 3H47V10L23 37L15 29ZM9 27L27 43L22 47L5 31ZM13 38L17 42L8 51L4 47Z",
    "M42 8H44L21 33L18 30Z",
    "M9 29L25 43L22 45L7 31Z"
  ],
  "mist-armor": [
    "#557c94",
    "#b5dce2",
    "#796d9a",
    "M16 8L25 13L34 8L43 14V27L36 24V43L31 48H19L14 43V24L7 27V14Z",
    "M16 13L25 18L34 13V25L25 29L16 25ZM18 32L25 36L32 32V40L25 44L18 40Z",
    "M21 19H29V25H21ZM14 29H36V32H14Z"
  ],
  "moon-pendant": [
    "#8378b7",
    "#ebdcff",
    "#e1bd80",
    "M23 3H28V10L35 14L41 22V34L34 43L24 46L14 42L8 34V22L15 14L23 10Z",
    "M27 15L20 20L17 27L20 34L27 37L34 33L29 32L25 27V22L30 17Z",
    "M23 5H28V12H23ZM34 19H37V22H40V25H37V28H34V25H31V22H34Z"
  ],
  "celestial-sword": [
    "#91c5de",
    "#e4fbff",
    "#f0c77b",
    "M41 2H48V9L43 18L24 37L15 28L32 8ZM9 26L28 44L23 49L4 31ZM12 39L17 44L9 52L4 47Z",
    "M42 6H45L40 17L22 34L19 30Z",
    "M8 28L15 34L18 31L23 36L20 39L26 44L23 47L5 31Z"
  ],
  "dragon-armor": [
    "#9c4c49",
    "#f0ba73",
    "#e8ce83",
    "M14 7L25 13L36 7L44 11L48 23L40 30L36 26V43L30 50H20L14 43V26L10 30L2 23L6 11Z",
    "M8 13L17 16L25 22L33 16L42 13L44 20L35 23L30 31H20L15 23L6 20ZM18 34H32V39H18Z",
    "M21 14H29V21H21ZM15 42L25 46L35 42L30 48H20Z"
  ],
  "star-talisman": [
    "#7865af",
    "#f5db9d",
    "#ad81b9",
    "M23 3H29L33 14L45 15L39 26L45 38L33 39L29 50H23L19 39L7 38L13 26L7 15L19 14Z",
    "M26 11L30 21L39 21L32 27L35 36L26 31L17 36L20 27L13 21L22 21Z",
    "M23 24H29V30H23Z"
  ],
  "oni-blade": [
    "#814554",
    "#f38569",
    "#e5ba77",
    "M34 4H47V12L42 18L42 24L24 39L14 29L25 18L28 10ZM8 26L28 45L23 50L3 31ZM12 40L17 45L9 53L4 48Z",
    "M39 8H44L38 19L22 35L18 30L30 17Z",
    "M8 28L15 35L19 32L23 36L20 40L26 45L23 48L5 31Z"
  ],
  "jade-shell": [
    "#397f75",
    "#a0d4a0",
    "#d9bc79",
    "M17 5H33L45 17V34L34 46H16L5 34V17Z",
    "M18 10H32L40 18V32L32 40H18L10 32V18ZM20 16H30L35 22V29L30 35H20L15 29V22Z",
    "M23 19H27V32H23ZM18 24H32V28H18Z"
  ],
  "eclipse-seal": [
    "#4b3b73",
    "#a68cda",
    "#f4cd83",
    "M18 4H34L46 16V35L34 47H18L6 35V16Z",
    "M19 9H33L41 17V34L33 42H19L11 34V17ZM23 15H31L36 20V31L31 36H23L17 31V20Z",
    "M25 14H30L24 20V29L30 35H25L18 30V20ZM39 8H42V11H45V14H42V17H39V14H36V11H39Z"
  ]
});
// Ressources HD : même identifiant et même cadre SVG que les icônes de secours.
const EQUIPMENT_HD=Object.freeze({
  "bamboo-blade": "assets/equipment/bamboo-blade.webp",
  "iron-blade": "assets/equipment/iron-blade.webp",
  "celestial-sword": "assets/equipment/celestial-sword.webp",
  "oni-blade": "assets/equipment/oni-blade.webp",
  "linen-robe": "assets/equipment/linen-robe.webp",
  "mist-armor": "assets/equipment/mist-armor.webp",
  "dragon-armor": "assets/equipment/dragon-armor.webp",
  "jade-shell": "assets/equipment/jade-shell.webp",
  "jade-charm": "assets/equipment/jade-charm.webp",
  "moon-pendant": "assets/equipment/moon-pendant.webp",
  "star-talisman": "assets/equipment/star-talisman.webp",
  "eclipse-seal": "assets/equipment/eclipse-seal.webp"
});
function attachEquipmentHD(svg,id){
 const src=Object.prototype.hasOwnProperty.call(EQUIPMENT_HD,id)?EQUIPMENT_HD[id]:null;
 if(!src)return;
 const ns=svg.namespaceURI,fallback=document.createElementNS(ns,'g');
 fallback.setAttribute('data-art-fallback','');
 while(svg.firstChild)fallback.append(svg.firstChild);
 svg.append(fallback);
 const image=document.createElementNS(ns,'image');
 image.setAttribute('width','56');image.setAttribute('height','56');
 image.setAttribute('preserveAspectRatio','xMidYMid meet');
 image.setAttribute('visibility','hidden');
 image.addEventListener('load',()=>{
  fallback.setAttribute('visibility','hidden');
  image.removeAttribute('visibility');
  svg.setAttribute('data-equipment-hd-ready','true');
 },{once:true});
 image.addEventListener('error',()=>{image.remove();svg.setAttribute('data-equipment-hd-ready','false');},{once:true});
 svg.append(image);image.setAttribute('href',src);
}
function createEquipmentIcon(item){
 const d=item&&Object.prototype.hasOwnProperty.call(EQUIPMENT_ART,item.id)?EQUIPMENT_ART[item.id]:null;
 if(!d)return null;
 const [base,light,trim,shape,detail,ornament]=d;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 56 56');svg.setAttribute('aria-hidden','true');
 svg.setAttribute('shape-rendering','crispEdges');svg.setAttribute('data-equipment-art',item.id);
 const add=(path,fill,outline=false)=>{const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',path);p.setAttribute('fill',fill);if(outline){p.setAttribute('stroke','#24182f');p.setAttribute('stroke-width','2.5');p.setAttribute('stroke-linejoin','miter');}svg.append(p);};
 add(shape,base,true);add(detail,light);add(ornament,trim);
 attachEquipmentHD(svg,item.id);
 return svg;
}
