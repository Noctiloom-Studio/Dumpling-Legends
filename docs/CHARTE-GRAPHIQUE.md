# Charte graphique — Dumpling Legends

Première passe de l’interface terminée sur dev. Cette charte décrit le socle technique ; elle ne constitue pas une validation des illustrations finales.

## Références communes

- Fond violet nuit : `#160f25` ; panneau : `#21162e` ; or : `#d7ad70` ; titres : `#ffe1a0`.
- Titres Georgia, texte courant système ; cadres sobres de 4 à 5 px de rayon, séparations dorées.
- Actions principales : hauteur minimale de 44 px (exceptions historiques pour certains contrôles compacts en largeur). Indicateur de focus visible.
- Raretés : bleu R, violet SR, or SSR. Le nom de la rareté reste écrit, même lorsque la couleur suffit visuellement.
- Conteneurs de jeu plafonnés à 1080 px sur grand écran ; chemins de fichiers relatifs.
- Images de décor en cover, illustrations de personnages sans déformation ; les SVG intermédiaires conservent leur rôle de secours.
- Animations courtes et désactivables ; aucun changement de cadence de combat.
- Pas de changement du titre déjà validé, ni du format de sauvegarde.
- Navigation principale unique et permanente sur tous les écrans de jeu ; masquée sur le titre. Zone dédiée sans superposition au contenu. Quitter un combat actif ou un résultat non enregistré exige une confirmation.

## Dispositions

| Écran | Mobile | Tablette | PC |
| --- | --- | --- | --- |
| Collection | 3 colonnes | 4 à partir de 700 px | 6 à partir de 1050 px |
| Équipements et forge | 2 | 3 | 4 |
| Équipe | Formation et réserve empilées | 2 panneaux | 2 panneaux |
| Invocations | Verticale | Selon orientation | Illustration et commandes côte à côte en paysage |
| Aventures | Verticale | 2 panneaux | 2 panneaux |
| Combat | Unités centrées | Unités centrées | Arène plafonnée |

Le défilement vertical reste autorisé pour les listes et les commandes qui ne tiennent pas dans une petite fenêtre. Pas de défilement horizontal prévu.

## Phase artistique restante

1. Village dédié : première illustration HD intégrée (`assets/ui/village-hd.webp`, 1672 × 941, 445 250 octets). Trois tuiles HD intégrées (`assets/ui/village-{campaign,dungeons,raids}-hd.webp`), 1536 px de large. Sanctuaire d’invocation HD intégré (`assets/ui/summon-sanctuary-hd.webp`, 1448 × 1086, 423 266 octets). Validation visuelle restante.
2. Douze sprites HD intégrés (`assets/heroes/`, WebP transparents 512 × 512), secours SVG conservé. Douze équipements HD intégrés (`assets/equipment/`, WebP transparents 256 × 256, 303 784 octets cumulés), secours SVG conservé. Trois colosses HD intégrés (`assets/raids/`, WebP transparents 512 × 512, 358 954 octets cumulés), secours SVG conservé. Cinq familles d’adversaires HD intégrées (`assets/enemies/`, WebP transparents 512 × 512, 336 836 octets cumulés), réutilisées pour les variantes de campagne et donjon ; secours SVG conservé. Trois boss de campagne HD intégrés (`assets/enemies/boss10.webp`, `boss20.webp`, `boss30.webp`, WebP transparents 512 × 512, 343 612 octets cumulés), identifiants distincts des raids et des familles ordinaires ; secours SVG conservé. Les illustrations approuvées peuvent différer des accessoires ou rôles d’origine ; les données du moteur ne sont pas modifiées.
3. Trois panoramas de campagne HD (1536 px de large) et quatre paysages de donjon peaufinés (768 × 512 px natifs, format 3:2, sans titre ni cadre, 696 244 octets cumulés) intégrés via `assets/ui/adventure-*-illustration.webp`, avec secours SVG. Pas d’agrandissement artificiel ; lisibilité sur grand écran à valider. Effets de combat intégrés (`battle-fx.js`, `battle-fx.css`) : neuf signatures élémentaires pixelisées, soins et boucliers distincts, techniques de raid, entrée en phase 2 et emblèmes victoire/défaite. Durée 360 ms à ×1, 180 ms à ×2, 90 ms à ×4 ; pictogrammes statiques avec mouvement réduit. Le dernier impact chiffré reste celui du moteur. Audit du rendu et des variantes d’arènes restant.
4. Audit technique consigné dans [AUDIT-GRAPHIQUE.md](AUDIT-GRAPHIQUE.md). Inventaire de 50 WebP actifs (5 992 694 octets) ; contrôles alpha, budget, secours et sous-chemin Pages ajoutés. Captures Chromium archivées par le workflow ; nouveau résultat CI, lecture des captures et validation propriétaire sur appareils réels restantes.

Les nouveaux assets doivent conserver les identifiants, les proportions et les emplacements des visuels existants. Leur intégration ne doit modifier ni les statistiques ni les sauvegardes. Aucun envoi sur main sans ordre du propriétaire.

## Refonte des interfaces — socle commun

`interface-dl.css` est chargé après les styles existants. Cadres à double filet, angles géométriques des dialogues, actions principales bronze et or, actions secondaires violettes, bandeaux et navigation harmonisés. Proportions, illustrations, raretés, moteur et sauvegarde conservés. Le titre principal reste inchangé. Première proposition à valider avant recomposition écran par écran ; la planche originale n’a pas été retrouvée dans le contexte de travail.

### Village principal — composition

`village-composition.css` dégage le paysage existant et rassemble les quatre raccourcis dans un dock au pied du décor. Le nom du lieu devient le titre unique. Campagne en vedette, donjons et raids en duo sur mobile ; activités latérales sur PC paysage à partir de 900 px et sur paysage compact. Le HUD, les identifiants, les actions et la navigation globale sont conservés. Les contrôles Chromium vérifient la place libre du décor, les limites des commandes, la séparation des zones et la présence du dock.

### Invocation — composition

`invocation-composition.css` agrandit les deux héros vedettes sur le sanctuaire, affine leur cadre et garde le décor visible. Tirages côte à côte, accès quotidien et collection regroupés. Résultats en trois colonnes sur mobile, cinq sur tablette et PC, avec fonds par rareté. Les coûts, probabilités, récompenses et mécanismes de sauvegarde sont inchangés. Nouveau contrôle de composition et parcours de dix tirages dans un contexte Chromium jetable.

### Collection et fiches — composition

`heroes-composition.css` renforce les fonds de rareté, agrandit les portraits, conserve les grilles 3/4/6 et les silhouettes des héros non découverts. Fiche : portrait central, quatre caractéristiques sur une ligne, puissance mise en évidence, équipements et compétences hiérarchisés. Les actions de progression et leurs coûts sont inchangés. Le défilement vertical reste autorisé. Contrôles de dimensions, de commandes et captures dédiées de fiche dans Chromium.

### Combat et récompenses — DL-02
Cartes des gains après enregistrement réussi : étoiles, pièces et cristaux séparés, équipement illustré par l’icône HD existante avec secours SVG. Première victoire et répétition explicites ; aucun gain en cas de défaite ou d’erreur. Le résumé textuel demeure accessible aux lecteurs d’écran. Noms et valeurs des unités à 11 px minimum, actions de résultat à 44 px minimum. Aucun changement de règles, de cadence, de sauvegarde ou d’assets. Recette physique restante.

### Arènes immersives — DL-03
La scène commune laisse apparaître les paysages HD régionaux. Unités sans fond de carte opaque, sprites carrés, ombres au sol, noms et jauges sur fond contrasté ; boss agrandis, anneau lumineux du tour actif, ciblage manuel explicite et avancée d’attaque orientée selon le camp. Cadence et effets élémentaires existants, mouvement réduit respecté. Aucun nouvel asset ni changement de moteur. La composition et les commandes sont contrôlées dans Chromium ; validation esthétique physique distincte.

DL-03b : en mode manuel, commandes visibles hors du défilement interne de la scène ; en paysage PC, alliés à gauche et adversaires à droite, avancée horizontale. Portrait court compacté sans diminuer les cibles tactiles ni supprimer les statistiques. L’arène peut défiler si nécessaire ; le journal reste accessible.

### DL-04 — Combat : scène et HUD
Formations opposées en quinconce en portrait comme en paysage. Jauges au-dessus des sprites, noms et valeurs détaillés accessibles dans le journal, portraits d’équipe et énergie sous la scène ; le portrait prêt du héros actif sélectionne la compétence existante en manuel. Aucun changement de portée, priorité de cible, règles, économie ou sauvegarde. Voir [Direction combat](DIRECTION-COMBAT.md).

### DL-05 — Terrasse de combat
Première référence : région lanternes uniquement. Lointain HD réemployé, sol original et premier plan séparés (`assets/arenas/`), points de contact des héros sur la terrasse, parallaxe lente avec pause et mouvement réduit. Conserver les autres décors jusqu’à validation de cette composition.


## Refonte AFK — décembre 2026

Couche `refonte.css` chargée après `dumpling.css` ; la retirer (avec `app-interface.js` et `app-combat-vivant.js`) rétablit l’interface précédente.

- Couleurs : nuit `#160f25`, laque prune `#2b1940`, or de lanterne `#f0c062`, crème `#fff1d6`, rouge torii `#d9483b` réservé aux pastilles, contour prune `#3b1d46`.
- Polices : Lilita One (titres, boutons, chiffres) et Nunito (texte), hébergées dans `assets/fonts/` (SIL OFL 1.1). Jeton `--dl-police-titre` ; Lilita n’a qu’une graisse, la synthèse du gras est désactivée.
- Titres d’écran : remplissage doré en dégradé, contour prune, comme le logo. Actions principales dorées en relief, actions secondaires laque prune ; les deux s’enfoncent à la pression.
- Pastille rouge : un cadeau, une mission ou une invocation ×10 attend le joueur.
- Combat : respiration des sprites, élan, impact, particules de l’élément, bandeau de compétence, K.-O. écrasé, résultat animé. Aucune animation avec « Réduire les animations » ou la préférence système.
