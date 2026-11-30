'use strict';
// Identité des boss de raid ; les règles et statistiques restent dans le moteur.
const RAID_ART=Object.freeze({
  "oni": {
    "colors": [
      "#b35b51",
      "#ec9870",
      "#f9d597",
      "#563344"
    ],
    "body": "M17 37H23V28H32V24H64V28H73V37H81V65H74V77H22V72H14V52H17Z",
    "head": "M22 35V20H17V10H25V17H32V29H64V17H71V10H79V20H74V35Z",
    "detail": "M24 58H72V67H66V75H30V67H24ZM27 41H40V48H27ZM56 41H69V48H56Z",
    "highlight": "M30 43H36V46H30ZM60 43H66V46H60ZM33 59H38V67H33ZM58 59H63V67H58Z",
    "extra": "M75 64L86 29H91L94 35L83 66L89 69L85 75L72 70Z"
  },
  "turtle": {
    "colors": [
      "#578d75",
      "#9fcea4",
      "#e9d69b",
      "#294e51"
    ],
    "body": "M12 53H18V37H28V26H58V30H72V42H79V51H90V66H80V75H16V68H8V58H12Z",
    "head": "M61 49H68V43H83V47H91V61H87V67H65Z",
    "detail": "M23 41H32V33H51V37H61V45H65V62H57V70H25V62H19V48H23ZM72 53H76V57H72ZM83 53H87V57H83Z",
    "highlight": "M34 38H49L58 47V59L49 66H34L25 59V47ZM37 46H46V59H37Z",
    "extra": "M8 67H24V78H8ZM44 67H58V78H44ZM73 67H87V78H73Z"
  },
  "moon-dragon": {
    "colors": [
      "#9a82c5",
      "#ddc8f4",
      "#f6e5ae",
      "#4e3b72"
    ],
    "body": "M14 57H21V45H30V38H44V47H33V57H41V64H57V55H61V40H78V48H86V65H79V75H67V82H36V76H20V69H14Z",
    "head": "M51 34H58V24H65V14H71V27H78V18H84V31H90V45H85V53H55V47H50Z",
    "detail": "M55 38H63V42H55ZM77 38H85V42H77ZM61 49H79V53H61ZM31 63H39V70H55V66H63V73H54V77H34Z",
    "highlight": "M60 28H65V20H69V30H65V34H60ZM78 28H83V22H85V31H81V34H78ZM64 44H77V47H64Z",
    "extra": "M8 56H13V48H18V41H24V46H20V52H16V60H8Z"
  }
});
// Sprites HD validés ; le dessin SVG reste disponible en secours.
const RAID_HD=Object.freeze({
  "oni": "assets/raids/oni.webp",
  "turtle": "assets/raids/turtle.webp",
  "moon-dragon": "assets/raids/moon-dragon.webp"
});
function attachRaidHD(svg,id){
 const src=Object.prototype.hasOwnProperty.call(RAID_HD,id)?RAID_HD[id]:null;
 if(!src)return;
 const ns=svg.namespaceURI,fallback=document.createElementNS(ns,'g');
 fallback.setAttribute('data-art-fallback','');
 while(svg.firstChild)fallback.append(svg.firstChild);
 svg.append(fallback);
 const image=document.createElementNS(ns,'image');
 image.setAttribute('width','96');image.setAttribute('height','88');
 image.setAttribute('preserveAspectRatio','xMidYMid meet');
 image.setAttribute('visibility','hidden');
 image.addEventListener('load',()=>{
  fallback.setAttribute('visibility','hidden');
  image.removeAttribute('visibility');
  svg.setAttribute('data-raid-hd-ready','true');
 },{once:true});
 image.addEventListener('error',()=>{image.remove();svg.setAttribute('data-raid-hd-ready','false');},{once:true});
 svg.append(image);image.setAttribute('href',src);
}
function createRaidPortrait(hero){
 const id=String(hero.id||'').replace(/^raid-/,'');
 const d=Object.prototype.hasOwnProperty.call(RAID_ART,id)?RAID_ART[id]:null;
 if(!d)return null;
 const [base,light,gold,shade]=d.colors,svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 96 88');svg.setAttribute('aria-hidden','true');svg.setAttribute('shape-rendering','crispEdges');svg.setAttribute('data-raid-art',id);
 const add=(shape,fill,outline=false)=>{const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',shape);path.setAttribute('fill',fill);if(outline){path.setAttribute('stroke','#25182e');path.setAttribute('stroke-width','2.5');path.setAttribute('stroke-linejoin','miter');}svg.append(path);};
 add('M10 80H86V84H10Z','#150d20');add(d.extra,shade,true);add(d.body,base,true);add(d.head,light,true);add(d.detail,shade);add(d.highlight,gold);attachRaidHD(svg,id);return svg;
}

// Bestiaire ordinaire : les variantes du moteur conservent le type d'accessoire.
// Les boss de campagne utilisent un catalogue graphique distinct.
const ENEMY_HD=Object.freeze({
  "bandit": "assets/enemies/bandit.webp",
  "wisp": "assets/enemies/wisp.webp",
  "scout": "assets/enemies/scout.webp",
  "shade": "assets/enemies/shade.webp",
  "herbalist": "assets/enemies/herbalist.webp"
});
const ENEMY_GEAR=Object.freeze({shield:'bandit',hat:'wisp',bow:'scout',mask:'shade',leaf:'herbalist'});
function enemyArtId(hero){
 const id=String(hero?.id||'');
 if(Object.prototype.hasOwnProperty.call(ENEMY_HD,id))return id;
 if(!/^(?:stage\d+-\d+|(?:forge|jade|moon|treasure)-[1-5]-\d+)$/.test(id))return null;
 return Object.prototype.hasOwnProperty.call(ENEMY_GEAR,hero.gear)?ENEMY_GEAR[hero.gear]:null;
}
const CAMPAIGN_BOSS_HD=Object.freeze({
  "boss10": "assets/enemies/boss10.webp",
  "boss20": "assets/enemies/boss20.webp",
  "boss30": "assets/enemies/boss30.webp"
});
function campaignBossArtId(hero){
 const id=String(hero?.id||'');
 return Object.prototype.hasOwnProperty.call(CAMPAIGN_BOSS_HD,id)?id:null;
}
function attachEnemyHD(svg,hero){
 const bossId=campaignBossArtId(hero),id=bossId||enemyArtId(hero);if(!id)return;
 const src=bossId?CAMPAIGN_BOSS_HD[id]:ENEMY_HD[id];
 svg.setAttribute('data-enemy-art',id);
 if(bossId)svg.setAttribute('data-campaign-boss-art',id);
 const ns=svg.namespaceURI,fallback=document.createElementNS(ns,'g');
 fallback.setAttribute('data-art-fallback','');
 while(svg.firstChild)fallback.append(svg.firstChild);
 svg.append(fallback);
 const image=document.createElementNS(ns,'image');
 image.setAttribute('width','64');image.setAttribute('height','64');
 image.setAttribute('preserveAspectRatio','xMidYMid meet');
 image.setAttribute('visibility','hidden');
 image.addEventListener('load',()=>{
  fallback.setAttribute('visibility','hidden');image.removeAttribute('visibility');
  svg.setAttribute('data-enemy-hd-ready','true');
 },{once:true});
 image.addEventListener('error',()=>{image.remove();svg.setAttribute('data-enemy-hd-ready','false');},{once:true});
 svg.append(image);image.setAttribute('href',src);
}
