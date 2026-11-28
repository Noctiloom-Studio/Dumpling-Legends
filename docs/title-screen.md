# Chantier 03 — Écran titre

## Assets à produire (originaux, non extraits d'une capture)
- assets/ui/title-background.webp : 1080 × 1920, sans texte ni personnages. Village fantasy asiatique, pagodes, cerisiers, lanternes, montagnes, crépuscule. Zone calme en haut pour le logo et en bas pour les boutons.
- assets/ui/title-logo.webp : 1200 × 600, alpha transparent. DUMPLING LEGENDS, doré, contour prune, emblème dumpling. Marges transparentes minimales.
- assets/ui/title-heroes.webp : 1200 × 1000, alpha transparent. Cinq héros chibi (chevalier, mage, archer, assassin, soigneur), silhouettes et couleurs distinctes, composition triangulaire.

Palette : #160f2a, #35204f, #8052a3, #d8aa58, #fff0c8. Pixel art HD. Les fichiers ci-dessus ne sont pas encore livrés ; les SVG intégrés au prototype sont uniquement des substituts.

## Critères
Portrait mobile prioritaire, aucune barre de défilement dans l'écran titre à taille normale, safe areas, boutons tactiles, focus clavier, réduction des animations selon préférences, plein écran facultatif, retour au titre depuis le village provisoire. Nouveautés, compte et paramètres via dialogues. Aucun compte distant ni jeu effectif à ce stade.

Lancer : python -m http.server 8000, ouvrir http://localhost:8000. Tester au minimum 320×568, 390×844, 768×1024, 1440×900. Ne pas fusionner avant validation visuelle.
