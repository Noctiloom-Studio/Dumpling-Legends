# Journal des travaux — Dumpling Legends

> Fichier partagé par les assistants (Claude, ChatGPT…) et le propriétaire. Règles : [`docs/REGLES-TRAVAIL.md`](https://github.com/Noctiloom-Studio/Noctiloom-Studio.github.io/blob/main/docs/REGLES-TRAVAIL.md) du dépôt de la boutique (publier sur ordre du propriétaire, accord obligatoire pour tout ce qui touche à la sauvegarde, tests sans erreur avant toute publication). À mettre à jour **dans le même envoi** que le travail.

## En cours

Qui travaille sur quoi en ce moment. Consulter cette liste **avant de modifier un fichier**.

| Depuis | Qui | Travail | Fichiers concernés |
| --- | --- | --- | --- |
|  |  |  |  |

## Erreurs remontées

Un problème trouvé : bogue, test en échec, avertissement. Le retirer (ou le passer dans le journal) une fois corrigé.

| Date | Signalé par | Problème | Comment le reproduire | État |
| --- | --- | --- | --- | --- |
|  |  |  |  |

## À terminer ou peaufiner

Ce qui est commencé, imparfait ou à améliorer, par ordre d'importance.

| Priorité | Sujet | Détail | Qui |
| --- | --- | --- | --- |
| 1 | DEV 17 : sauvegardes | Plan approuvé ; export/import, secours et préférences intégrés ; test sur appareil à confirmer | Propriétaire |
| 2 | Profil local du bouton « Compte » | Remplacer par le module commun `noctiloom-profil.js` (T-046) ; accord du propriétaire requis car cela touche la sauvegarde | ChatGPT / Claude |
| 3 | Tests et contrôles automatiques | Contrôles du commit 1f262bb réussis ; contrôles collection et fiches à confirmer | ChatGPT |
| 4 | Promotion sur `main` et kit d'installation | T-045, sur ordre du propriétaire | Propriétaire |
| 5 | Refonte graphique | Les neuf chantiers de première passe et la navigation globale ont passé leurs contrôles. Phase HD engagée : décor, trois tuiles, sanctuaire, douze héros, douze équipements et sept paysages intégrés ; quatre donjons remplacés par des paysages 768 × 512 px sans cartouche ; trois colosses de raid HD intégrés ; cinq familles ordinaires HD intégrées ; trois boss de campagne HD intégrés ; effets de combat élémentaires et de raid intégrés ; audit technique final consigné dans docs/AUDIT-GRAPHIQUE.md ; nouveaux contrôles CI et validation visuelle sur appareils à confirmer. | ChatGPT |
| 6 | Refonte AFK : validation | Interface (polices Lilita One/Nunito, boutons dorés, pastilles, gains en pictogrammes, lanternes) et combat vivant à valider sur appareils réels ; l’écran titre utilise aussi la nouvelle police de titre (à confirmer ou à exclure) | Propriétaire |
| 7 | Réglage « Effets sonores » | Non mémorisé : revient à « activé » à chaque chargement. Le mémoriser ajouterait une préférence à la sauvegarde : accord du propriétaire requis | Propriétaire |

## Tests

État des tests au dernier envoi. Aucun test ne doit être affaibli ou désactivé pour passer.

| Date | Commande ou contrôle | Résultat | Remarque |
| --- | --- | --- | --- |
| 18 déc. 2026 | `node tests/regression.mjs` puis `node tests/browser.mjs` (Chromium, chemin /Dumpling-Legends/), deux passages | Réussis | 248 assertions, 118 simulations, 18 tests de sauvegarde, 7 résolutions, nouveau parcours « Interface et combat vivants » animations actives |
| 30 nov. 2026 | Contrôles GitHub sanctuaire (1f262bb) | Réussis | Moteur, Chromium, tirage réel et déploiement DEV |
| 30 nov. 2026 | Contrôles GitHub village recomposé (2018f71) | Réussis | Moteur, Chromium et déploiement DEV |
| 30 nov. 2026 | Contrôles GitHub socle d’interface (c778b95) | Réussis | Moteur, Chromium et déploiement DEV |
| 30 nov. 2026 | Contrôles GitHub audit renforcé (f7ee434) | Réussis | Moteur, 118 simulations, 7 résolutions Chromium, secours graphiques et 52 captures |
| 30 nov. 2026 | Contrôles GitHub effets de combat (d6a5e3d) | Réussis | Moteur et Chromium, déploiement terminé |
| 30 nov. 2026 | Contrôles GitHub boss de campagne HD (43a4c9a) | Réussis | Moteur et Chromium, déploiement terminé |
| 30 nov. 2026 | Contrôles GitHub ennemis ordinaires HD (d0ae0f6) | Réussis | Moteur et Chromium, déploiement terminé |
| 30 nov. 2026 | Contrôles GitHub colosses HD (a1bbc20) | Réussis | Moteur et Chromium, déploiement terminé |
| 30 nov. 2026 | Contrôles GitHub finition des donjons (8c729b3) | Réussis | Moteur et Chromium, déploiement terminé |
| 30 nov. 2026 | Contrôles GitHub paysages d’aventure (47fc734) | Réussis | Moteur et Chromium, déploiement terminé |
| 30 nov. 2026 | Contrôles GitHub équipements HD (5003098) | Réussis | Moteur et Chromium, déploiement terminé |
| 30 nov. 2026 | Contrôles GitHub douze héros HD (b354c90) | Réussis | Moteur et Chromium, déploiement terminé |
| 30 nov. 2026 | Contrôles GitHub dix héros HD (ec67f88) | Réussis | Moteur et Chromium, déploiement terminé |
| 30 nov. 2026 | Contrôles GitHub sanctuaire HD (5678f65) | Réussis | Moteur et Chromium, déploiement terminé |
| 30 nov. 2026 | Contrôles GitHub tuiles HD (0f90c69) | Réussis | Moteur et Chromium, déploiement terminé |
| 30 nov. 2026 | Contrôles GitHub décor HD du village (94c581f) | Réussis | Moteur et Chromium, déploiement terminé |
| 29 nov. 2026 | Contrôles GitHub navigation permanente (3adbdb9) | Réussis | Moteur et Chromium, sept résolutions, déploiement terminé |
| 29 nov. 2026 | Contrôles GitHub harmonisation (9aefaf4) | Réussis | Moteur et Chromium, sept résolutions, déploiement terminé |
| 29 nov. 2026 | Contrôles GitHub des combats (c6e87d3) | Réussis | Moteur et Chromium, déploiement terminé |
| 29 nov. 2026 | Contrôles GitHub des aventures (dcb107a) | Réussis | Moteur et Chromium, déploiement terminé |
| 29 nov. 2026 | Contrôles GitHub inventaire et forge (50a3076) | Réussis | Moteur et Chromium, déploiement terminé |
| 29 nov. 2026 | Contrôles GitHub collection et équipe (4bb0e5c) | Réussis | Moteur et Chromium, déploiement terminé |
| 29 nov. 2026 | Contrôles GitHub des héros (5e1e854) | Réussis | Moteur et Chromium, déploiement terminé |
| 29 nov. 2026 | Contrôles GitHub de l’invocation (4c4b9a3) | Réussis | Moteur et Chromium, déploiement terminé |
| 29 nov. 2026 | Contrôles GitHub du village (7ce30fd) | Réussis | Moteur et Chromium, déploiement terminé |
| 29 nov. 2026 | Suite moteur et syntaxe JS | 248 assertions, 118 simulations réussies | Exécution du moteur dans le contexte JavaScript ; workflow et navigateur à vérifier |

## Journal

Une ligne par travail terminé, la plus récente en haut.

| Date | Qui | Travail | Vérifié | Non vérifié |
| --- | --- | --- | --- | --- |
| 18 déc. 2026 | Claude | Refonte AFK — combat vivant : nouveau `app-combat-vivant.js` (présentation seule). Entrée des combattants, respiration, élan au corps à corps ou tir à distance selon le rôle, impact (recul, éclair, particules de l’élément sur un canevas superposé), chiffres qui jaillissent, secousse et anneau sur les compétences, bandeau de compétence (×1 et ×2), K.-O. écrasé avec fumée, court instant avant le résultat (toute pression sur un bouton enregistre aussitôt), écran de victoire animé (rayons, étoiles, butin). Bruitages synthétisés en Web Audio, réglage « Effets sonores ». Moteur, règles, cadence de base et sauvegarde inchangés ; tout mouvement coupé par « Réduire les animations ». | Suite complète verte deux fois ; nouveau parcours Chromium animations actives (bandeau, particules sans débordement, sortie immédiate sans perte de résultat, rayons, note intacte) ; captures mobile et PC relues | Ressenti, son et fluidité sur appareils réels |
| 18 déc. 2026 | Claude | Refonte AFK — interface : `refonte.css` et `app-interface.js`. Polices libres auto-hébergées (Lilita One pour les titres et boutons, Nunito pour le texte, `assets/fonts/`, licences OFL jointes) via le jeton `--dl-police-titre` (Georgia reste la valeur par défaut sans la couche) ; titres dorés cerclés, boutons en relief, onglet actif lumineux, pastilles (cadeau, missions, invocation ×10), fondu entre écrans, lanternes du village, gains en pictogrammes (texte conservé pour les lecteurs d’écran), rappel du mode manuel affiché seulement en manuel, trois raccourcis en double retirés de l’écran Équipe, icône de la page reliée (`assets/app-icon.svg`). | Suite complète verte ; captures 360, 390, 768 et 1366 px relues | Validation esthétique du propriétaire |
| 18 déc. 2026 | Claude | Nettoyage : 41 fichiers versionnés jamais chargés retirés (l’historique Git les conserve), scripts renommés sans numéro de version, 30 feuilles de style réunies dans `dumpling.css` dans leur ordre de cascade d’origine. | Suite complète verte avant toute autre modification | |
| 16 déc. 2026 | Noctiloom Studio | DL-05 : première terrasse de combat dédiée aux lanternes, deux calques SVG originaux (sol en perspective et végétation/pétales), paysage HD distant réemployé, ombres de contact et dérive différentielle discrète. Autres régions, formations, HUD, commandes et moteur inchangés. [Nexus nº 28](https://github.com/Noctiloom-Studio/Noctiloom-Nexus/issues/28) | CI DL-04 49909809721 verte ; tests de sol sous les sprites, fichiers et mouvement réduit/pause ajoutés | CI 49911803726 et 49912100904 : moteur vert, assertion pause échouée. Diagnostic : le parcours avait déjà activé le mouvement réduit du jeu (animation supprimée, état running par défaut). Sélecteur de pause renforcé ; test enrichi pour isoler réglage du jeu, système, pause et reprise, puis restaurer le réglage, sans affaiblir les assertions. CI 49912391489 entièrement verte ; captures 360 × 640, 390 × 844 et 1366 × 768 examinées. Raccord visible et dernier héros coupé sur PC (déjà présent DL-04) : DL-05b plein cadre, éclairage doré du sol, taille adaptée et test de visibilité intégrale des sprites. Nouvelle CI et validation esthétique à confirmer ; main inchangée |
| 16 déc. 2026 | Noctiloom Studio | DL-04 : références AFK Arena et Valkyrie Connect proposées par Vekamel ; composition en formations opposées y compris en portrait, HUD de cinq portraits avec PV/énergie réels et raccourci de compétence du héros actif, détails dans le journal ; mode manuel compact, moteur et assets préservés. [Direction combat](DIRECTION-COMBAT.md) · [Nexus nº 26](https://github.com/Noctiloom-Studio/Noctiloom-Nexus/issues/26) | CI DL-03b 49907935747 verte ; contrôles de synchronisation HUD et ciblage ajoutés | Nouvelle CI, captures et validation physique à confirmer ; main inchangée |
| 16 déc. 2026 | Noctiloom Studio | DL-03b : après examen des captures de la CI verte 49906925719, commandes manuelles placées hors du défilement de l’arène ; scène défilante sur écran court, camps côte à côte sur PC paysage, composition portrait compactée. Contrôle navigateur de non-chevauchement et visibilité des commandes. [Nexus nº 26](https://github.com/Noctiloom-Studio/Noctiloom-Nexus/issues/26) | Captures 360×640, 390×844 et 1366×768 examinées ; problème de commandes sous la ligne de flottaison identifié ; CI 49907661892 : moteur réussi, erreur de déclaration doublon dans le nouveau test, corrigée sans suppression d’assertion | Nouvelle CI et rendu physique à confirmer ; main et moteurs inchangés |
| 16 déc. 2026 | Noctiloom Studio | DL-03 : arène commune approuvée par Vekamel, cartes opaques retirées, sprites sur ombres au sol, boss agrandis, lumière régionale et avancée d’attaque selon le camp ; jauges et ciblage conservés, mouvement réduit respecté. Contrôles de composition sur les quatre parcours Chromium. [Nexus nº 26](https://github.com/Noctiloom-Studio/Noctiloom-Nexus/issues/26) | CI DL-02 49905528873 verte ; première CI DL-03 49906681514 : moteur réussi, assertion de composition échouée. Taille des sprites bornée par la largeur pour maintenir le carré ; diagnostic enrichi sans affaiblir le test | Nouvelle CI DL-03 et rendu physique à confirmer ; main et moteurs inchangés |
| 16 déc. 2026 | Noctiloom Studio | DL-02 : récompenses en cartes (étoiles, pièces, cristaux, équipement HD), distinction première victoire/répétition, aucun gain affiché en cas de défaite ou erreur ; textes de combat à 11 px minimum et actions de résultat à 44 px. Contrôles Chromium ajoutés au parcours 320 px. [Nexus nº 25](https://github.com/Noctiloom-Studio/Noctiloom-Nexus/issues/25) | CI DL-01b 49898765285 verte ; sources relues | Nouvelle CI et recette physique à confirmer ; main et moteurs inchangés |
| 16 déc. 2026 | Noctiloom Studio | DL-01b : accès direct à la campagne depuis la formation, désactivé si vide avec indication. Recette Chromium enrichie : tirages reproductibles isolés, cinq héros, victoire 1-1, pièces/cristaux/objet, répétition sans bonus initial, niveau 1-2 et rechargement. Règles, économie et sauvegarde inchangées. [Nexus nº 22](https://github.com/Noctiloom-Studio/Noctiloom-Nexus/issues/22) | Sources relues ; CI DL-01 49896989494 réussie | CI du nouveau commit et appareils réels à confirmer ; main inchangée |
| 16 déc. 2026 | Noctiloom Studio | DL-01 : accès direct à la formation depuis les résultats d’invocation ; contrôle Chromium ajouté sur un contexte vierge de 320 × 640 (tirage simple, réserve, ajout, collection, rechargement) ; tests existants conservés, aucune modification du moteur ou de la sauvegarde. [Nexus nº 22](https://github.com/Noctiloom-Studio/Noctiloom-Nexus/issues/22) | Sources relues ; CI de départ 46452866882 verte | CI du nouveau commit et recette physique à confirmer ; main inchangée |
| 30 nov. 2026 | ChatGPT | Refonte interfaces phase 4 : collection et fiches, portraits agrandis, fonds par rareté, puissance mise en évidence, sections de compétences et équipement ; contrôles et captures de fiche | Sources relues, sanctuaire validé | CI et rendu physique à confirmer |
| 30 nov. 2026 | ChatGPT | Refonte interfaces phase 3 : sanctuaire, héros vedettes agrandis, commandes secondaires regroupées, résultats par rareté ; test de composition et tirage réel dans un contexte isolé | Sources relues, village précédent validé | CI et captures à confirmer ; rendu physique non vérifié |
| 30 nov. 2026 | ChatGPT | Refonte des interfaces phase 2 : village recomposé, décor dégagé, raccourcis en bas, HUD raffiné et activités latérales en paysage PC ; contrôles de composition sur sept résolutions | Sources relues, socle précédent validé | Nouveaux contrôles Chromium et captures à confirmer ; rendu physique non vérifié |
| 30 nov. 2026 | ChatGPT | Refonte des interfaces phase 1 : socle commun, double filet, boutons bronze et violet, fenêtres, bandeaux et navigation ; moteur et sauvegarde inchangés | Sources relues | CI et rendu à confirmer ; planche originale non disponible dans ce contexte |
| 30 nov. 2026 | ChatGPT | Audit graphique final : inventaire de 50 WebP actifs (5 992 694 octets), 35 sprites ; contrôles alpha et budget, parcours au sous-chemin Pages, ressources HTTP et cinq secours SVG, captures Chromium archivées par CI | Tests et déploiement d6a5e3d réussis ; sources et inventaire relus ; rapport docs/AUDIT-GRAPHIQUE.md | Nouveau workflow, captures, rendu et performances sur appareils réels à confirmer ; aucun moteur ni sauvegarde modifié |
| 30 nov. 2026 | ChatGPT | Effets visuels de combat : neuf signatures élémentaires pixelisées, attaques et compétences, soins, boucliers, trois techniques de raid, entrée en phase 2 et emblèmes de résultat ; effets de 360/180/90 ms, respect du mouvement réduit | Contrôles GitHub et Chromium réussis (d6a5e3d) | Rendu en jeu à confirmer ; le moteur ne transmet qu’un dernier impact chiffré par tour, aucun dégât multiple inventé |
| 30 nov. 2026 | ChatGPT | Trois boss de campagne validés et détourés, WebP 512 × 512 (343 612 octets cumulés), raccordés aux identifiants boss10, boss20 et boss30 ; secours SVG conservé | Contrôles GitHub et Chromium réussis (43a4c9a) | Rendu en jeu à confirmer ; aucun changement moteur ou sauvegarde |
| 30 nov. 2026 | ChatGPT | Cinq familles ennemies ordinaires illustrées et détourées, WebP 512 × 512 (336 836 octets cumulés), variantes de campagne et donjon raccordées selon leur accessoire moteur ; SVG en secours | Contrôles GitHub et Chromium réussis (d0ae0f6) | Rendu en jeu à confirmer ; aucun changement moteur ou sauvegarde |
| 30 nov. 2026 | ChatGPT | Intégration de la planche validée des trois colosses : Oni de cendre, Tortue de jade, Dragon de la lune ; WebP transparents 512 × 512, 358 954 octets cumulés ; affichage partagé et secours SVG | Contrôles GitHub et Chromium réussis (a1bbc20) | Rendu en jeu à confirmer ; adversaires ordinaires et boss de campagne restent provisoires ; moteur et sauvegarde inchangés |
| 30 nov. 2026 | ChatGPT | Finition des donjons : quatre paysages natifs 768 × 512, WebP 696 244 octets cumulés, remplacement aux mêmes chemins pour menus et arènes ; sol dégagé, sans titre ni cadre | Contrôles GitHub et Chromium réussis (8c729b3) | Rendu sur appareils à confirmer ; définition native 768 px, pas de génération individuelle Full HD |
| 30 nov. 2026 | ChatGPT | Phase HD : trois panoramas de campagne (1536 px de large) et quatre décors de donjon provisoires (352–357 × 372 px, extraits sans cartouche), WebP 813 492 octets cumulés ; affichage dans les aventures et arènes avec secours SVG | Contrôles GitHub et Chromium réussis (47fc734) | Quatre donjons remplacés lors de la finition suivante ; rendu réel à confirmer |
| 30 nov. 2026 | ChatGPT | Phase HD : douze équipements approuvés, détourés et normalisés en WebP 256 × 256 (303 784 octets cumulés), affichage commun et secours SVG | Contrôles GitHub et Chromium réussis (5003098) | Rendu en jeu à confirmer ; aucun changement des statistiques ni de la sauvegarde |
| 30 nov. 2026 | ChatGPT | Phase HD : Akari et Tsuki approuvés, détourés et intégrés en WebP 512 × 512 (282 990 octets cumulés), collection complète de douze sprites HD | Contrôles GitHub et Chromium réussis (b354c90) | Rendu en jeu à confirmer ; aucun changement du moteur ni de la sauvegarde |
| 30 nov. 2026 | ChatGPT | Phase HD : dix sprites détourés approuvés, WebP 512 × 512 (968 740 octets cumulés), affichage commun et secours SVG ; Akari et Tsuki provisoires | Contrôles GitHub et Chromium réussis (ec67f88) | Rendu réel et cohérence visuelle des accessoires à confirmer ; aucun rôle ni statistique modifié |
| 30 nov. 2026 | ChatGPT | Phase HD : sanctuaire du Serment des lanternes, WebP 1448 × 1086, 423 266 octets ; ancien SVG en secours ; interface et tirages inchangés | Contrôles GitHub et Chromium réussis (5678f65) | Validation visuelle à confirmer |
| 30 nov. 2026 | ChatGPT | Phase HD : trois illustrations originales des activités, WebP 1536 px de large, 509 816 octets cumulés ; SVG conservés en secours | Contrôles GitHub et Chromium réussis (0f90c69) | Rendu visuel et validation propriétaire à confirmer |
| 29 nov. 2026 | ChatGPT | Phase HD : illustration originale du village, WebP 1672 × 941, 445 250 octets, fond titre conservé en secours | Contrôles GitHub et Chromium réussis (94c581f) | Rendu visuel et validation propriétaire à confirmer |
| 29 nov. 2026 | ChatGPT | Navigation principale permanente sur tous les écrans de jeu, hors titre ; confirmation d’abandon et protection des résultats non enregistrés ; audit des transitions | Contrôles GitHub et Chromium réussis (3adbdb9) | Validation visuelle sur appareils à confirmer |
| 29 nov. 2026 | ChatGPT | Harmonisation finale : en-têtes, dialogues, missions, marges du village, charte commune, contrôles responsive élargis et vérification des ressources CSS | Contrôles GitHub et Chromium réussis (9aefaf4) | Validation visuelle sur appareils et assets HD à produire |
| 29 nov. 2026 | ChatGPT | Refonte des combats : arènes contextualisées, indicateurs, retours visuels par tour, résultat victoire/défaite et réduction des animations ; moteur inchangé | Contrôles GitHub et Chromium réussis (c6e87d3) | Rendu visuel à confirmer |
| 29 nov. 2026 | ChatGPT | Refonte des aventures : sept décors SVG pixelisés, chemin de campagne, quatre donjons et trois portraits de raid, panneaux adaptés aux écrans | Contrôles GitHub et Chromium réussis (dcb107a) | Rendu visuel à confirmer |
| 29 nov. 2026 | ChatGPT | Refonte inventaire et forge : douze icônes SVG originales, cadres de rareté, niveaux de forge et panneaux responsive | Contrôles GitHub et Chromium réussis (50a3076) | Rendu visuel à confirmer |
| 29 nov. 2026 | ChatGPT | Refonte collection, fiches et équipe : progression visuelle, grille responsive, panneaux de statistiques, formation et réserve ; logique de jeu inchangée | Contrôles GitHub et Chromium réussis (4bb0e5c) | Rendu visuel à confirmer |
| 29 nov. 2026 | ChatGPT | Douze portraits SVG individuels, partagés entre invocation, collection, équipe et combat ; sprites adverses conservés | Contrôles GitHub et Chromium réussis (5e1e854) | Validation visuelle et portraits HD définitifs à produire |
| 29 nov. 2026 | ChatGPT | Refonte de l’invocation : sanctuaire original en SVG pixelisé, héros vedettes, panneau des tirages et résultats ; probabilités et moteur inchangés | Contrôles GitHub et Chromium réussis (4c4b9a3) | Rendu visuel à confirmer |
| 29 nov. 2026 | ChatGPT | Refonte graphique du village : HUD, navigation et trois tuiles illustrées en SVG pixelisé ; écran titre, logique et sauvegarde inchangés | Contrôles GitHub et Chromium réussis (7ce30fd) | Validation visuelle sur appareils à confirmer |
| 29 nov. 2026 | ChatGPT | Plan de sauvegarde validé par le propriétaire ; export JSON, import vérifié, secours local et préférences persistantes | 18 assertions supplémentaires ; clé principale inchangée | Nouveaux contrôles Chromium et test appareil à confirmer |
| 29 nov. 2026 | ChatGPT | DEV 17 réglages de session, DEV 18 équilibrage et optimisation, DEV 19 contrôles | 248 assertions ; 118 combats ; syntaxe ; identifiants ; sauvegarde inchangée | CI et Chromium du commit d169764 réussis ; import/export traité dans l’envoi suivant |
| 29 nov. 2026 | Claude | Création de ce journal et des règles de travail du propriétaire | Fichier créé | |
