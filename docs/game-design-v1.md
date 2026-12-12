# Conception du jeu : jalon v1.0 « finition »

Dernier jalon du plan docs/plan-sc3000.md : le jeu complet. Toutes les fonctionnalités de SimCity 3000 sont dans le
moteur (v0.2 à v0.13) et dans la vue 3D (v0.14) ; v1.0 ajoute ce qui fait un jeu fini : des **défis**, de la
**musique**, le jeu sur **mobile**, l'**accessibilité**, une **traduction anglaise**, le **partage d'une ville par un
lien** et la **documentation de contribution**. Jalon de la page seulement : aucun changement du moteur ni du format
de sauvegarde ; comparaisons C++ inchangées.

## Ce que voit le joueur
* **Défis** (à la place des scénarios du jeu d'origine, dont les fichiers ne sont pas dans le dépôt) : un menu
  « Défis » propose des objectifs datés sur une ville d'exemple ou une nouvelle ville : « 12 000 habitants en
  50 ans », « Trésorerie positive pendant 20 ans », « Pollution moyenne sous 45 », « Toutes les récompenses
  débloquées », « Une ville neuve sans manque d'électricité », etc. (au moins 6). Un défi se gagne ou se perd ; le
  résultat est annoncé et gardé (meilleurs résultats dans `localStorage`, avec repli sans stockage).
* **Musique** : une musique d'ambiance générée dans le navigateur (Web Audio, sans fichier, accords lents et
  doux), qui suit l'heure du jour de la vue 3D quand elle est visible ; bouton « Musique » (coupée par défaut), volume.
* **Mobile** : la carte 2D se déplace au doigt (glisser), se zoome à deux doigts, un appui pose l'outil ; la page
  se range en une colonne sous 700 px (panneaux repliés sous la carte, palette en bandeau défilant).
* **Accessibilité** : la carte se parcourt au clavier (flèches : curseur de tuile, Entrée : appliquer l'outil,
  annonce de la tuile pour les lecteurs d'écran), tous les panneaux ont des titres et des rôles, contraste suffisant,
  respect de `prefers-reduced-motion` (pas d'animation de l'eau ni du cycle jour/nuit).
* **Traduction** : un sélecteur « Langue : Français / English » traduit l'interface fixe (en-tête, palette,
  titres des panneaux, boutons, menus) ; les textes générés restent en français dans ce jalon (limite documentée).
* **Partager** : « Partager la ville » produit un lien qui contient la ville (sauvegarde compressée dans l'ancre de
  l'adresse) ; ouvrir ce lien charge la ville. Taille bornée (`MAX_SHARE_BYTES`), refus clair au-delà.
* **Contribuer** : `CONTRIBUTING.md` (règles de code, organisation des jalons et des chantiers, vérifications,
  comment ajouter une règle étendue de bout en bout).

## Contrat (fixé avant les chantiers)
* Défis : module pur `web/challenges-model.js` : une table de défis `{ id, title, start: { sample | seed },
  goal(snapshot) -> "won" | "lost" | "running", deadline }` ; `snapshot` lu du moteur par des méthodes existantes
  (population, date, fonds, évaluation, statistiques des règles étendues quand elles existent). Évaluation une fois
  par mois de jeu, bornée.
* Partage : `web/share-model.js` encode la sauvegarde (`City.save_cty()` ou la méthode de sauvegarde existante, voir
  `web/saves.js`) avec `CompressionStream("deflate-raw")` puis base64url dans `#ville=` ; décodage symétrique ;
  `MAX_SHARE_BYTES` = 60 000 octets compressés ; toute erreur → message et ville inchangée.
* Traduction : `web/i18n.js` (+ `web/i18n-en.js`) : `t(key)` et `applyLanguage(root)` sur des éléments marqués
  `data-i18n` ; langue gardée dans `localStorage` ; `lang` du document mis à jour. Extension : palette et messages
  (voir « Livré »), mêmes dictionnaires, `onLanguageChange` pour relabelliser sans rechargement.
* Musique : `web/music-model.js` (pur : suite d'accords, durées, enveloppes, choix selon l'heure) et
  `web/music.js` (Web Audio, créé seulement après un geste du joueur).
* Mobile et clavier : `web/touch.js` (+ modèle pur des gestes), `web/keyboard-map.js` (+ modèle pur du curseur),
  CSS `@media (max-width: 700px)`.

## Chantiers
| Chantier | Rôle | Fichiers |
|---|---|---|
| **Défis et partage** | Sonnet | `web/challenges-model.js`, `web/challenges-ui.js`, `web/css/challenges.css`, `web/share-model.js`, `web/share-ui.js`, panneaux dans `web/index.html` et `web/main.js` (features), tests |
| **Musique et accessibilité** | Haiku | `web/music-model.js`, `web/music.js`, `web/keyboard-map.js` (+ modèle), réglages `prefers-reduced-motion` (couches d'ambiance), tests |
| **Mobile, traduction, contribution** | Haiku | `web/touch.js` (+ modèle), CSS mobile, `web/i18n.js`, `web/i18n-en.js`, attributs `data-i18n` dans `web/index.html`, `CONTRIBUTING.md`, tests |

## Critères d'acceptation
Comparaisons C++ inchangées ; chaque défi testé (gagné, perdu, en cours) ; partage aller-retour testé (ville
identique, refus au-delà de la taille) ; gestes et curseur clavier testés (modèles purs) ; traduction testée (toutes
les clés présentes dans les deux langues) ; musique testée (modèle pur, rien avant un geste) ; e2e : gagner un défi
simple, partager puis rouvrir une ville, passer en anglais, parcourir la carte au clavier ; tous les tests verts ;
relecture.

## Livré (intégration)
* **Défis et partage** (Sonnet) : `web/challenges-model.js` (8 défis décrits par des données : conditions
  `{ metric, op, target }`, genre « atteindre » ou « tenir », échéance en années ; **écart au contrat** : pas de
  fonction `goal()`, pour afficher l'objectif en texte et tester chaque défi), `web/challenges-ui.js` (démarrage par
  les chemins de la page, évaluation une fois par mois de jeu, meilleurs résultats gardés) ; `web/share-model.js` et
  `web/share-ui.js` (lien `#ville=` : deflate-raw + base64url des octets de la sauvegarde, 60 000 octets compressés au
  plus, garde contre les décompressions géantes, erreurs en français, ville inchangée). Les objectifs ont ensuite été
  équilibrés sur le vrai moteur (section « Équilibrage des défis »).
* **Musique et accessibilité** (Haiku) : `web/music-model.js` + `web/music.js` (accords lents, rien avant un geste,
  arrêt qui ferme le contexte audio ; limite : toujours les accords du jour, la page n'expose pas la lumière de la
  vue 3D) ; `web/keyboard-map-model.js` + `web/keyboard-map.js` (curseur au clavier, Maj + flèche par 8 tuiles,
  Entrée = clic, annonce polie) ; `prefers-reduced-motion` fige le jour et l'eau.
* **Mobile, traduction, contribution** (Haiku) : `web/touch-model.js` + `web/touch.js` (zoom à deux doigts et
  déplacement par transformation CSS de la carte 2D, qui n'avait ni zoom ni déplacement) ; `web/css/mobile.css`
  (une colonne sous 700 px, panneaux repliables d'un appui sur leur titre ; **écart au contrat**, décidé à l'intégration :
  les panneaux restent ouverts par défaut, pour que les conseils urgents restent visibles, et la palette garde ses
  lignes, tous les outils restant à l'écran, ses groupes repliables (v0.14) la raccourcissant) ; `web/i18n.js` +
  dictionnaires français et anglais (interface fixe ; limite : noms des outils et textes générés restent en
  français, levée ensuite, voir ci-dessous) ; `CONTRIBUTING.md`.
* **Traduction étendue** (Haiku, intégration) : la palette se traduit sans rechargement (`web/palette-text.js`
  pour les textes purs, `web/palette-dom.js` pour les boutons, `web/palette-groups.js` pour les titres de groupe) :
  noms des outils moteur et des outils étendus à nom fixe, titres des groupes, prix « gratuit » / « au survol »,
  info-bulles, lignes de l'aide clavier. Les titres de groupe gardent leur libellé français comme identifiant
  stocké (`data-group-key`) : changer de langue ne réinitialise jamais les groupes repliés. `web/messages-text.js`
  donne les 61 messages du moteur en anglais (`MESSAGE_TEXT_EN`), et le journal les réécrit au changement de
  langue depuis le numéro du message. Les titres des conseillers (`advisor.*`) sont traduits, pas leurs
  diagnostics. `i18n.js` expose `translateOr`, `currentLanguage` et `onLanguageChange` (un écouteur qui jette est
  journalisé, les autres s'exécutent). Tests : `web/test/palette-text.test.mjs`, `palette-dom.test.mjs` (faux DOM),
  `i18n-lang.test.mjs`, `messages.test.mjs` (messages en anglais), `i18n-dict.test.mjs` (clés des deux langues),
  et `web/e2e/finish.test.mjs` (titre de groupe et nom d'outil en anglais, puis en français).
  Noms traduits (suite) : les **zones** (clés `zone.<lettre>.<densité>`, neuf) et les **bâtiments étendus** (clés
  `building.<genre>`, les 34 genres des tables de `web/structures-model.js`) ; `nameOf(genre, lang)` et
  `zoneLabel(genre, densité, lang)` prennent la langue (défaut : celle de la page), la palette les relit au
  changement de langue (`toolName`), le bilan de l'énergie reprend les noms `tool.coal_power` et `tool.nuclear_power`
  pour les deux centrales classiques, et le bandeau d'actualités (`web/news-model.js`) garde des enregistrements
  qu'il écrit à l'affichage (clés `news.*`), donc suit la langue au redessin. Tests : `web/test/names-i18n.test.mjs`
  (chaque genre a un nom français et un anglais, les zones dans les deux langues, relabellisation) et
  `web/e2e/finish.test.mjs` (un nom de bâtiment en anglais, puis en français).
  Limites restées en français : coûts « par tuile » des pompes et conduites, indices des outils eau (« glisser
  pour poser une ligne »), motifs de refus du survol et des actions (`resultMessage`), libellés du journal
  (« Important », « Voir sur la carte »), titres des panneaux construits par le code, et les textes des panneaux
  qui entourent les noms (statuts « Débloquée — à poser », « Verrouillée », « Posée » ; « âge », « puissance »,
  « tuiles » des centrales ; « Satisfaction », « Recette » ; titres et libellés des outils Zonage et Bâtiments),
  diagnostics des conseillers, sons.
* e2e : `web/e2e/challenges.test.mjs`, `web/e2e/share.test.mjs`, `web/e2e/finish.test.mjs` (anglais, clavier).

## Équilibrage des défis
Les cibles du premier jet étaient des estimations. Chaque défi est maintenant mesuré sur le moteur wasm réel
(`web/test/challenges-balance.test.mjs`, lancé par `scripts/test-wasm.sh`) : il ne doit **pas être gagné au départ**,
doit être **perdu si le joueur ne fait rien**, et doit être **gagné par un jeu simple**.

**Règles de jugement.**
* `warmup` (mois, 0 par défaut) : un défi « atteindre » ne peut pas être gagné pendant ce délai. Les villes d'exemple
  démarrent avec des relevés périmés de leur fichier (pollution, approbation : 0 puis 77 à 89), d'où 12 mois pour les
  défis de pollution et d'approbation.
* Après un changement de mois, la population est recomptée par morceaux (0, 11 000, 36 000, puis la vraie valeur) :
  un défi « atteindre » est jugé à **chaque rafraîchissement** (une lecture basse ne peut que retarder la victoire) ;
  un défi « tenir » reste jugé une fois par mois.
* Les statistiques d'énergie et de récompenses n'agissent qu'avec les bâtiments étendus : ces défis appellent
  `set_structure_rules(true)` en premier dans `enable`.
* Les anciens résultats gardés pour un identifiant renommé (`pop-50000`, `approval-70`) sont ignorés comme un
  identifiant inconnu.

**Mesures** (sans action : le moteur seul ; mois de jeu depuis le départ).

| Défi | Ville | Objectif | Sans action | Jeu simple (gagné au mois) |
|---|---|---|---|---|
| `first-year` Une année sans perdre d'argent | Haight | fonds ≥ 995 000 $ tenus 1 an | fonds 1 000 000 $ au départ, 991 094 $ dès le mois 4 : perdu (mois 4) | les trois budgets à 50 % (avec ou sans impôt à 10 %) : gagné (12) ; l'impôt à 10 % seul : perdu |
| `pop-12000` 12 000 habitants en 50 ans | graine 2050 | population ≥ 12 000 | 0 habitant : perdu (600) | route, centrale à charbon, 8 zones puis une zone par mois selon la demande : gagné (48) |
| `treasury-20` Trésorerie positive 20 ans | Kyoto | fonds > 0 tenus 20 ans | fonds 0 à ~9,5 ans : perdu (114) | les trois budgets à 25 % : gagné (240) ; un impôt de 9 à 12 % seul ne suffit pas |
| `clean-air` Pollution sous 45 | Haight | pollution ≤ 45 et ≥ 100 000 hab., 5 ans, warmup 12 | pollution réelle 55 à 60 : perdu (60) | ordonnances de lutte contre la pollution et de recyclage : gagné (12) ; une seule ne suffit pas |
| `all-rewards` Toutes les récompenses | Yokohama | 5 récompenses en 3 ans | 3 au départ, 4 d'elles-mêmes : perdu (36) | impôt à 3 % (0 à 3 % marche) : gagné (12) |
| `power-ok` Ville neuve sans manque d'électricité | graine 7 | ≥ 4 000 hab. et bilan électrique ≥ 0 en 6 ans | 0 habitant : perdu (72) | même construction que `pop-12000` : gagné (21 à 22) |
| `new-town` Ville neuve de 8 000 habitants | graine 2050 | population ≥ 8 000 en 25 ans | 0 habitant : perdu (300) | même construction : gagné (34) |
| `approval-85` Habitants satisfaits | Kyoto | approbation ≥ 85 % et ≥ 100 000 hab., 3 ans, warmup 12 | la ville se vide en une dizaine d'années : perdu (36) | impôt à 3 % : gagné (17) ; 2 % gagne au mois 12, 0 %, 1 % et 4 % et plus perdent |

**Autres mesures utiles.** Sans action, Haight garde environ 170 000 habitants et perd environ 9 000 $ par an ;
Kyoto et Yokohama se vident en une dizaine d'années. La pollution de Haight est réellement de 55 à 60, celle de
Yokohama de 55 à 81 : viser 30 ou moins était inatteignable. Les départs : pollution 37 (Haight), approbation 0 puis
77 à 89 (relevé périmé, d'où le warmup).

**Limites.** Les jeux simples sont des preuves de faisabilité, pas des stratégies optimales ; le test joue sans
catastrophes. Pendant un mois de jeu, l'affichage de la population d'un défi « atteindre » peut brièvement montrer la
valeur partielle du recomptage.
