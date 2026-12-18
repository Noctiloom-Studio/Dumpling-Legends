// Icônes de l'interface : pixel art HD (grille 64 × 64 agrandie ×4, assets/ui/icones/*.png), produit par
// outils/icones/pixeliser.py à partir des dessins de outils/icones/dessiner.py.
export const NOMS=["aventure", "cadeau", "coffre", "cristal", "donjon", "el-eau", "el-feu", "el-foudre", "el-glace", "el-lune", "el-nature", "el-ombre", "el-terre", "el-vent", "epee", "equipe", "etoile", "fleche", "heros", "invocation", "menu", "missions", "pause", "piece", "raid", "reglages", "retour", "role-archer", "role-assassin", "role-boss", "role-combattant", "role-gardien", "role-mage", "role-soigneur", "sac", "son"];
const ALIAS={fleche:'fleche'};
export function icone(nom,classe='ico'){const n=ALIAS[nom]||nom;return `<img class="${classe}" src="assets/ui/icones/${n}.png" alt="" aria-hidden="true" draggable="false" decoding="async">`;}
export function noeudIcone(nom,classe='ico'){const t=document.createElement('template');t.innerHTML=icone(nom,classe);return t.content.firstChild;}
