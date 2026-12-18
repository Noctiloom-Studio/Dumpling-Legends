# Icônes de l'interface

Les icônes de `assets/ui/icones/` sont des dessins vectoriels écrits par `dessiner.py` :

    python3 outils/icones/dessiner.py

Style commun : silhouette franche cernée de prune (comme les héros), matières en dégradé éclairé par le haut,
reflet blanc en haut à gauche, accents dorés. Chaque SVG est autonome et reste net à toutes les tailles.

Pour ajouter une icône : écrire sa fonction de dessin (repère 64 × 64), l'ajouter à `DESSINS`, relancer le script,
puis ajouter son nom à la liste `NOMS` de `jeu/icones.js`.
