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

## Icônes peintes (qualité finale)

Les icônes définitives sont peintes comme les héros et les équipements (générateur d'images ou illustrateur),
par planches de 3 × 3 sur fond transparent ou uni violet nuit (#241838). L'ordre des icônes de chaque planche est
dans `PLANCHES` de `importer.py` :

    python3 outils/icones/importer.py planche1.png planche2.png planche3.png planche4.png
    python3 outils/icones/importer.py --planche=2 elements.png     # une seule planche

Le fond est retiré, chaque icône est détourée, centrée et écrite en PNG 256 × 256 à la place de la version pixel art.
