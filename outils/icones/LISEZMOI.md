# Icônes de l'interface

Les icônes de `assets/ui/icones/` sont en pixel art HD, dans la direction artistique des héros :

    python3 outils/icones/pixeliser.py

1. `dessiner.py` décrit chaque icône en formes simples (repère 64 × 64) : silhouettes, matières, ornements
   du jeu (nuages dorés, nœuds chinois, houppes, laque rouge).
2. `pixeliser.py` les rend dans Chromium (Playwright), les réduit à une grille de 64 × 64, puis les traite en pixel
   art : silhouette nette, liseré prune d'un pixel, arêtes éclairées en haut à gauche, teintes décalées (ombres
   prune, lumières crème dorée), palette réduite et tramage ordonné. Agrandies ×4 au plus proche voisin (PNG 256 px).

Pour ajouter une icône : écrire sa fonction de dessin, l'ajouter à `DESSINS`, relancer `pixeliser.py`,
puis ajouter son nom à la liste `NOMS` de `jeu/icones.js`.
