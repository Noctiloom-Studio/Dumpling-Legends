# Audit graphique final — Dumpling Legends

Date : 30 novembre 2026. Référence auditée : `d6a5e3de69de2d0b4824fd77b58cdd240e2a68bd` (dev). Tests moteur et Chromium et déploiement GitHub Pages réussis à cette référence.

## Inventaire et poids

| Famille | Images WebP | Octets |
| --- | ---: | ---: |
| Écran titre actif | 3 | 723094 |
| Village et activités | 4 | 955066 |
| Sanctuaire | 1 | 423266 |
| Héros | 12 | 1251730 |
| Équipements | 12 | 303784 |
| Aventures | 7 | 1296352 |
| Raids | 3 | 358954 |
| Ennemis et boss de campagne | 8 | 680448 |
| Total actif | 50 | 5992694 |

L’ancien composite du titre (612842 octets) est conservé à part ; il n’est pas chargé par le titre actuel. Ce total sur disque n’est ni le poids d’une page ni une mesure réseau. Le titre actif représente 723094 octets d’images. Les illustrations restent chargées à leur utilisation ; les couches CSS de secours peuvent être chargées également. Aucun fichier historique supprimé sans nécessité.

## Résultats de l'examen

- Identité visuelle commune : violet nuit, or, titres Georgia, assets chibi et fantasy asiatique ; 35 sprites carrés avec conservation des proportions. Les décors utilisent cover (recadrage, pas d’étirement).
- Navigation unique sur tous les écrans de jeu, hors titre ; protections de sortie du combat et du résultat non enregistré conservées. Les fenêtres modales bloquent normalement l’interaction avec le fond.
- Chromium : quatre parcours complets (360×640, 390×844, 768×1024, 1366×768), trois contrôles complémentaires de navigation (320×568, 844×390, 1920×1080). Défilement vertical prévu pour certaines listes, aucun objectif de zéro défilement vertical universel.
- Ressources : catalogues, dimensions, décodage, références CSS/HTML déjà testés. Les contrôles ajoutés vérifient les en-têtes WebP, l’alpha, un budget de 7 Mio et les secours réels des cinq familles (héros, objets, raids, ennemis, boss de campagne).
- Effets : signatures des neuf éléments, cadence 360/180/90 ms, réglage de mouvement réduit et un impact par tour. La limite du dernier impact chiffré du moteur reste assumée.
- Tests renforcés sur le chemin de publication `/Dumpling-Legends/`, erreurs HTTP dans les parcours complets et captures Chromium de référence (quatre tailles).
- Aucun changement des moteurs, de la progression, des données sauvegardées ou de la branche main.

## Réserves avant publication

1. Vérifier les résultats du nouveau workflow et examiner les captures produites ; les captures ne constituent pas une validation visuelle automatique.
2. Contrôler le rendu sur Android, iOS/Safari, tablette et PC physiques : contraste, recadrage des décors de 768 px, taille et lisibilité des personnages, confort des commandes, fluidité et consommation. Aucun FPS, temps de chargement réel ou score Lighthouse mesuré dans cet audit.
3. Vérifier les effets de raid et boss en conditions réelles. Les tests de correspondance et de chargement ne constituent pas un parcours visuel exhaustif de chaque combat.
4. Les accessoires illustrés de certains héros peuvent différer de leur rôle initial ; les boss de donjon réutilisent les familles existantes. Variantes d’arènes distinctes non produites ; les sept paysages sont réutilisés.
5. Les sujets hors refonte (profil commun T-046 et promotion main T-045) restent ouverts et nécessitent l’ordre du propriétaire.

Conclusion : intégration artistique du périmètre défini terminée, audit technique renforcé ; validation visuelle propriétaire et appareils réels restante. Ne pas annoncer une validation finale de publication avant ces contrôles.
