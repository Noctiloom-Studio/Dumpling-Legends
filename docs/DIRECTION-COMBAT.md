# Direction combat — références et objectifs DL-04

Le 16 décembre 2026, Vekamel juge DL-03 encourageant mais encore loin de la finalité et recommande AFK Arena et Valkyrie Connect. Les références servent à concevoir la hiérarchie, pas à recopier des éléments protégés. Le jeu reste en pixel art HD, héros bao et palette violet nuit/or.

## Observations
- AFK Arena : formation opposée avant le combat, scène centrale dégagée, jauges de vie au-dessus des personnages et portraits permanents avec énergie en bas. Capture et analyse : https://www.gameophage.com/jeux/article/afk-arena/396 ; formation : https://afk.guide/afk-arena-beginner-guide/ ; guide : https://theriagames.com/afk-arena/guides/beginners
- Valkyrie Connect : personnages et boss occupent la scène, portraits/états regroupés en bas ; compétences déclenchables et automatisables. Source éditeur : https://www.a-tm.co.jp/en/news/service-4062/ ; captures : https://store.steampowered.com/app/1261240/

## Première traduction sur DEV
- Deux formations en quinconce, alliés à gauche, adversaires à droite, même en portrait. Positions visuelles seulement, aucune incidence tactique nouvelle. Ombres et jauges réduites au-dessus des sprites ; boss seul agrandi. Cibles manuelles toujours tactiles.
- HUD de cinq emplacements maximum : portraits existants, PV et énergie issus du moteur, héros actif et prêt distingués. Appuyer sur le portrait prêt du héros actif sélectionne la compétence existante, sans avancer le tour ni choisir automatiquement une cible.
- Journal et état détaillé de tous les combattants accessibles, contrôles auto/vitesse/pause conservés. Le moteur actuel reste au tour par tour ; pas de minuterie, de jauge collective ou de nouvelle attaque inventée.
- Contrôler les résolutions existantes, le ciblage, le passage à l'auto, les gains et la persistance. Ne pas publier sur main sans ordre.

## Étapes artistiques proposées (non réalisées)
1. Une arène de référence conçue comme décor de combat avec sol jouable, arrière-plan et premiers plans indépendants (pas une simple illustration recadrée).
2. Sprites de combat orientés trois-quarts et animés (repos, attaque, compétence, impact, K.O.) à partir des identités existantes. Tester d'abord Bao le Brave et un adversaire ordinaire.
3. Effets de compétence liés au vrai événement du moteur, trajectoires et impacts synchronisés, lisibles en vitesse accélérée et mouvement réduit.
4. Boss et raids : cadrage spécifique, phase et jauge de boss, effets de phase ; aucune nouvelle mécanique sans conception validée.
5. Harmoniser préparation, collection, fiche de héros et récompenses à partir de la référence jouable. Validation esthétique par Vekamel, indépendante de la CI.

## DL-05 — Première arène de référence (16 décembre)
Vekamel autorise la production. Le sentier des pétales reçoit une terrasse de pierres en perspective dessinée sur grille, une balustrade de fond et des pétales/végétaux en premier plan. Deux SVG distincts de 1024 × 768 (grille logique 512 × 384), paysage HD existant en lointain, horizon au-dessus des points de contact des sprites. Dérive lente indépendante du lointain et du premier plan, arrêt à la pause et en mouvement réduit. Le décor ne capte aucun clic. Première référence à valider avant déclinaison aux six autres ambiances. Pas de modification de la sauvegarde, du moteur ni des sprites.
