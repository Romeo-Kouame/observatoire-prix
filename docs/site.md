# Site public : parcours et design

Ce document décrit le site public (étape 3) : ce que montre chaque page, ce qui se passe après
chaque clic, et les règles de design. La maquette animée de l'accueil sert de référence visuelle.

## 1. Public et but

- **Pour qui** : des journalistes, des ONG et des organisations gouvernementales. Ils veulent une
  réponse rapide (« qu'est-ce qui a bougé ? »), puis des chiffres à citer ou à télécharger.
- **Ce que le site apporte** par rapport à l'application de l'OCPV : l'historique, la comparaison
  entre régions, les hausses signalées et l'export des données.
- **Ce qu'il ne fait pas** : il n'a ni compte, ni formulaire, ni publicité. Il lit l'API et ne
  stocke rien sur le visiteur.

## 2. Pages et parcours

| Page | Adresse | Contenu |
|---|---|---|
| Accueil | `/` | Quoi de neuf cette semaine ? |
| Semaine passée | `/semaines/<date>` | La même page pour une autre semaine (date du lundi) |
| Produit | `/produits/<slug>` | Historique national, détail par région, export |
| Produits | `/produits` | Liste par catégorie, avec recherche |
| Méthode et sources | `/methode` | Source, calculs, seuils, limites connues |
| API | `/api` | Lien vers la documentation OpenAPI, exemples |
| Mentions légales | `/mentions-legales` | Éditeur, hébergeur, licence des données |
| Page introuvable | toute autre adresse | Message clair, liens vers l'accueil et les produits |

Une page Régions (`/regions/<slug>`) était prévue. Elle est retirée pour l'instant : la page
produit compare déjà les régions entre elles, et le cœur du projet reste le pipeline.

### Ce qui se passe après chaque action

**Accueil**

- Le champ « Suivre un produit » propose des noms pendant la frappe. « Voir l'historique » ou
  Entrée ouvre la page du produit. Si aucun produit ne correspond, la liste `/produits?q=…`
  s'ouvre, filtrée sur le texte tapé : elle dit qu'aucun produit ne correspond et propose la
  liste complète.
- « ← 2 novembre » et « 7 décembre → » passent d'une semaine comparable à l'autre, sans
  recharger la page. Chaque semaine a sa propre adresse, qu'on peut partager :
  `/semaines/2026-11-02`. On n'utilise pas `/?semaine=…`, pour une raison de coût : un paramètre
  d'adresse oblige Next.js à reconstruire la page à chaque visite, donc à rappeler l'API, alors
  qu'une adresse par semaine donne une page statique, construite une fois puis gardée en cache.
- Un clic sur une ligne (hausse, baisse, barre) ouvre la page du produit, sur la même semaine.
- Le survol d'un point de région affiche la région et sa variation. Le clavier donne la même
  information au focus.
- « Voir les chiffres en tableau » déplie le tableau de tous les produits, sans changer de page.
- « Télécharger les données (CSV) » télécharge le fichier de la semaine affichée.
- Le bouton lune/soleil change de thème. Le choix est gardé sur cet appareil (`localStorage`, pas
  de cookie).

**Produit**

- En tête : le prix médian de la dernière semaine publiée, le nombre de régions au prix fiable,
  l'écart entre régions et la dernière variation sur 4 semaines qu'on a pu calculer.
- Courbe du prix médian national, puis courbes des régions choisies (trois au plus, plus le
  national en gris). Le choix des régions modifie l'adresse (`?regions=poro,gbeke`), pour
  pouvoir partager la vue. Il est lu et écrit dans le navigateur : la page reste statique.
  Une région garde sa couleur quand on en retire une autre.
- Sous la courbe, une note explique pourquoi la courbe (médiane des régions relevées chaque
  semaine) et la variation sur 4 semaines (chaque région comparée à elle-même) peuvent différer.
- Les deux formats de bulletin (gros/détail jusqu'en août 2024, min/max/moyen depuis février 2025)
  sont séparés par une coupure visible et un texte. Ils ne sont jamais reliés par une ligne.
- Une semaine sans bulletin reste un trou dans la courbe, et un prix douteux est un point
  creux avec sa note.
- « Par région, une semaine » : barres classées, avec un sélecteur de semaine. Un prix douteux
  est une barre en pointillé, hors de l'échelle et hors de la médiane.
- Chaque graphique a son tableau dépliable. « Télécharger l'historique (CSV) » exporte tous les
  prix du produit.
- Les données du produit (environ 2 000 prix régionaux) sont intégrées à la page, sous une forme
  compacte : 28 Ko compressés pour le gombo. Changer de région ou de semaine ne rappelle donc
  pas l'API.

**Produits**

- Liste par catégorie, avec le prix médian et la variation de la semaine affichée par défaut à
  l'accueil. Le filtre réécrit l'adresse (`?q=`) sans recharger la page.

### États prévus sur chaque page

| État | Ce que voit le lecteur |
|---|---|
| Chargement | Le cadre de la page est déjà là (rendu côté serveur). Seuls les graphiques arrivent avec un fondu. |
| Semaine non comparable | Un bandeau explique pourquoi. La page montre alors la dernière semaine comparable. C'est l'état réel au 23 décembre 2026 : le bulletin du 9 novembre manque, donc celui du 7 décembre n'a pas de point de comparaison. |
| Aucune hausse ou baisse nette | Une phrase le dit, suivie des plus fortes variations sous le seuil. |
| Produit non comparable | Il est listé à part, avec la raison, sans variation calculée. |
| API indisponible | Les pages déjà construites restent servies, jusqu'à 30 jours. Une page jamais construite affiche un message simple, un bouton « Réessayer » et un lien vers les bulletins de l'OCPV. |
| Adresse inconnue | Une page 404 sobre, avec des liens vers l'accueil et les produits. Pour un produit ou une semaine inconnus, la toute première visite répond 200 avec `noindex`, puis 404 ensuite (voir « Qualité »). |

## 3. L'accueil, bloc par bloc

1. **En-tête** : nom, menu (Quoi de neuf, Produits, Méthode, API) et bouton de thème.
2. **Barre de semaine** : semaine affichée, semaines voisines, source et unité (FCFA par kg).
3. **Bandeau** (si la semaine n'est pas comparable).
4. **Titre et chapô** : une phrase générée à partir des données (« le gombo, la tomate et le
   piment ont nettement augmenté »). Elle est construite par des règles simples, sans texte
   inventé.
5. **Recherche de produit** : c'est l'action principale de la page.
6. **Chiffres clés** : hausses nettes, baisses nettes, alertes régionales, produits comparés.
7. **La plus forte hausse** : grand chiffre, puis un graphique où chaque point est une région.
   Ce graphique montre directement comment le chiffre national est calculé : la médiane des
   variations régionales.
8. **Les hausses nettes** : une ligne par produit à +15 % ou plus, avec la distribution des régions
   et la part des régions en alerte.
9. **Les baisses nettes** : même principe, ou un message s'il n'y en a pas.
10. **Tous les produits** : barres divergentes autour de zéro, avec les seuils de ±15 %. Les
    produits non comparables sont listés à part. Un tableau complet est disponible.
11. **Méthode en trois points**, liens de téléchargement et vers l'API.
12. **Pied de page** : source OCPV, mention « nos calculs, pas des chiffres officiels »,
    conditions de réutilisation, liens légaux.

## 4. Direction artistique : « Carnet de marché »

Le site doit ressembler à un bulletin bien imprimé : un fond papier, du texte à l'encre, et de la
couleur seulement pour les données. Ce choix a deux raisons :

- **Lisibilité** : quand le décor est neutre, la seule chose colorée de la page est la hausse
  qu'on veut montrer.
- **Confiance** : le public lit des chiffres officiels. Un style sobre et éditorial inspire plus
  confiance qu'un tableau de bord tape-à-l'œil.

### Couleurs

Les contrastes sont mesurés sur le fond des cartes. Le minimum est 4,5:1 pour le texte et 3:1
pour les tracés.

| Rôle | Clair | Contraste | Sombre | Contraste |
|---|---|---|---|---|
| Papier (fond de page) | `#F3F0E8` | | `#100F0C` | |
| Carte | `#FBFAF7` | | `#191814` | |
| Encre | `#18170F` | 17,2:1 | `#EFECE4` | 15,1:1 |
| Encre secondaire | `#5D594E` | 6,7:1 | `#A6A194` | 6,9:1 |
| Encre tertiaire (axes) | `#6F6A5E` | 5,2:1 | `#8F8A7E` | 5,2:1 |
| Filet | `#E4DFD3` | | `#2C2A24` | |
| Hausse, tracé | `#EC4647` | 3,6:1 | `#EB6263` | 5,5:1 |
| Hausse, texte | `#B42A21` | 6,1:1 | `#FF8F84` | 8,1:1 |
| Baisse, tracé | `#257DE0` | 4,0:1 | `#338CED` | 5,2:1 |
| Baisse, texte | `#1F5FB8` | 5,9:1 | `#82B6F4` | 8,4:1 |
| Sous le seuil | `#938D80` | 3,2:1 | `#6E6A5F` | 3,3:1 |
| Région choisie 1 | `#6A4CE2` | 5,4:1 | `#9887EF` | 6,0:1 |
| Région choisie 2 | `#008F72` | 3,9:1 | `#00A888` | 5,9:1 |
| Région choisie 3 | `#A86F00` | 4,1:1 | `#D28E05` | 6,4:1 |
| Avertissement (fond) | `#F5E7C8` | encre 14,7:1 | `#2B2416` | encre 13,0:1 |
| Surligneur (mots forts du chapô) | `#F0D27E` | encre 12,2:1 | `#7A5C14` | encre 5,3:1 |

- **Rouge et bleu** sont une paire divergente : ce qui monte contre ce qui baisse, et le gris pour
  ce qui ne bouge pas assez. Le contrôle daltonisme (script `validate_palette.js`) passe dans les
  deux thèmes, avec un écart ΔE de 23 en clair et 21 en sombre, pour un seuil de 8.
- **Les trois couleurs de région** (violet, vert, ocre) servent seulement à distinguer les
  régions superposées sur la courbe. Elles passent le même contrôle daltonisme, avec un écart
  minimal de 10,5 en clair et de 10,0 en sombre. Le nom de la région est toujours dans la légende,
  et au bout de sa courbe sur grand écran.
- **Le signe double toujours la couleur** : +29,2 % ou −12,0 %. Le sens se lit donc même sans
  la couleur.
- **Le thème sombre a ses propres teintes**, vérifiées sur le fond sombre. Ce n'est pas une
  inversion automatique. Le lecteur le choisit, et le site suit d'abord le réglage du système.

### Typographie

- **Bricolage Grotesque** pour les titres seulement (graisse 650 à 700, approche −3,5 %). Elle
  donne du caractère sans gêner la lecture.
- **Inter** pour le texte et pour tous les chiffres. Les chiffres tabulaires ne servent que dans
  les colonnes et sur les axes. Les grands chiffres gardent leurs proportions.
- **Échelle** : 100, 46, 38 (titres) · 20, 15, 14 (texte) · 13, 12 (légendes et axes, jamais
  moins).
- Les deux polices sont sous licence SIL Open Font. En production, elles sont servies par le site
  lui-même (`next/font`), sans appel à Google.
- **Typographie française** : espace fine insécable avant %, ? et :, et vrai signe moins (−).

### Formes

- Rayons : 24 px pour les cartes, 999 px pour les boutons et les champs.
- Une seule ombre, très diffuse, sur la carte principale. Partout ailleurs, des filets.
- Largeur de contenu : 1 200 px, avec des marges de 32 px.

## 5. Mouvement

Le principe : **le mouvement explique la donnée, il ne la décore pas**.

| Élément | Animation | Pourquoi |
|---|---|---|
| Titre | Les lignes montent derrière un masque, à 90 ms d'écart | Donne le rythme d'une une de journal |
| Grand chiffre | Monte de la même façon, après le titre | On lit la réponse juste après la question |
| Points des régions | Partent de la médiane et vont à leur place | Montre que le chiffre national est la médiane des régions |
| Trait de médiane | Se dresse depuis l'axe | Attire l'œil sur la valeur de référence |
| Courbe de prix | Se dévoile de gauche à droite | Le temps se lit de gauche à droite |
| Barres | Partent de zéro | Une barre se lit depuis sa base |
| « Rejouer » (barres des régions) | Une semaine toutes les 350 ms : chaque région glisse vers son nouveau rang, chaque barre s'étire vers son nouveau prix, le trait de médiane se déplace | On voit qui double qui et quand la médiane bouge. Seulement les semaines du même format : les deux séries ne se suivent jamais |
| Sections | Apparaissent en entrant à l'écran | Guide la lecture vers le bas |
| Survol | Fond léger, flèche qui avance de 6 px | Montre qu'on peut cliquer |
| Changement de page | L'ancienne page s'efface (150 ms), puis la nouvelle apparaît (210 ms). L'en-tête ne bouge pas | On reste dans le même carnet : seul le contenu change |
| Semaine précédente ou suivante | La page glisse de 50 px dans le sens du temps, la barre des semaines reste en place | Le sens du glissement dit si l'on recule ou si l'on avance |
| Nom d'un produit → sa page | Le nom cliqué vole jusqu'au titre de la page | L'œil ne perd pas ce qu'il a choisi |
| Mots forts du chapô | Surlignés au feutre, mot après mot, de gauche à droite, une fois, après le titre | Désigne la réponse dans la phrase |
| Titres de section | Les mots s'allument l'un après l'autre en entrant à l'écran (ordinateur seulement) | Marque le début d'une partie sans retenir la lecture |
| Fil de lecture | Un trait d'encre en haut de l'écran avance avec le défilement | Dit où l'on en est d'une longue page |
| Menu | Le trait sous la page en cours glisse vers le lien survolé, puis revient | Montre où mène le clic, en partant d'où l'on est |
| En-tête | Collé en haut, il se replie quand on descend et revient dès qu'on remonte | Rend l'écran à la lecture (124 px sur téléphone) sans obliger à remonter tout en haut pour changer de page |
| Changement de thème | Le nouveau thème s'étend en cercle depuis le bouton ; l'icône passe de la lune au soleil, comme une éclipse | Le changement part de l'endroit du clic |

- **Courbe** : expo-out, `cubic-bezier(.16, 1, .3, 1)`. Départ rapide et arrivée douce, ce qui
  donne une impression de précision.
- **Durées** : 1 à 1,4 s pour les entrées, 0,25 s pour le survol. L'écart entre éléments va de
  35 à 80 ms.
- **Défilement** : on utilise les animations CSS liées au défilement (`animation-timeline:
  view()`) là où le navigateur les connaît. Ailleurs, les éléments sont simplement visibles.
- **Accessibilité** : avec « Réduire les animations », tout s'affiche d'emblée. Rien ne boucle.
  Sans animation, rien n'est caché : la page est complète.
- **Performance** : deux règles, vérifiées sur le site en ligne avec Lighthouse mobile
  (23/12/2026, médiane de 3 passages, 7 pour la page produit).
  - On n'anime que des boîtes HTML (un `div`, ou un `<svg>` entier posé en calque), et seulement
    `transform` et `opacity` : Chrome les anime sur la carte graphique. Un élément à l'intérieur
    d'un SVG est redessiné par le fil principal à chaque image. D'où les calques : les points, le
    trait de médiane et les courbes sont posés au-dessus du dessin fixe.
  - Le chapô, plus grand texte du haut de page, s'affiche sans fondu : Google chronomètre
    l'affichage de ce texte (LCP), et un texte invisible au départ retarde cette mesure.

  | Accueil | Score | Blocage | Dessin | LCP |
  |---|---|---|---|---|
  | Avant | 62 | 3,8 s | 790 ms | 2,9 s |
  | Après | 73 | 1,1 s | 310 ms | 2,7 s |
  | Sans aucune animation (repère) | 77 | 0,8 s | 80 ms | 2,8 s |

  La page produit ne change pas (score 85, blocage 0,44 s). Lighthouse varie beaucoup d'un
  passage à l'autre avec les animations (de 56 à 74 sur l'accueil « avant ») : ne jamais conclure
  sur un seul passage.
- **« Rejouer »** : glissement des lignes par la technique FLIP (noter la place à l'écran avant
  le changement, puis animer depuis cette place), avec l'API Web Animations plutôt que des
  transitions CSS. Les transitions envoient des événements à la page (40 par semaine) que React
  traite pour rien : sur 5 s de lecture, processeur ralenti 4 fois, le travail du fil principal
  est passé de 4,4 s à 3,4 s (repère sans glissement : 2,0 s). Mesures, puis annulations, puis
  animations, en trois passes séparées pour ne recalculer la page qu'une fois. Pendant la
  lecture, `will-change` garde les calques d'une semaine à l'autre (gain mesuré faible et
  fragile). Avec « Réduire les animations », les semaines défilent sans glissement. Rien ne se
  joue au chargement : sur la page produit en ligne, score médian 82 et blocage 542 ms sur 9
  passages, contre 85 et 444 ms sur 7 avant, un écart dans le bruit de la mesure (JS +1 Ko).
- **Transitions entre pages** : API View Transitions du navigateur, déclenchée par React
  (`<ViewTransition>`) et par Next.js (`transitionTypes` sur les liens de semaine). Le navigateur
  photographie l'ancienne et la nouvelle page, puis n'anime que ces images.
  - React ne nomme qu'un repère d'un pixel par page, et l'animation porte sur la racine, dont le
    navigateur ne photographie que la partie visible. Envelopper toute la page obligeait Chrome à
    la photographier en entier : sur un changement de semaine (processeur ralenti 4 fois,
    9 passages), le fil principal travaillait 2,0 s, contre 0,9 s sans transition. Avec la
    racine : 1,6 s contre 0,7 s. Le reste vient de Chrome lui-même : deux recalculs du style de
    toute la page, au début et à la fin de chaque transition. Mesures très bruitées sur ce PC.
  - React annule l'animation de la racine, sauf si `<html>` porte un nom de transition posé à la
    main : d'où `view-transition-name: root` dans le layout.
  - Le titre ne vole que si la page produit est déjà chargée au moment du clic. Les liens de
    produit la préchargent en entier au survol, au toucher ou au focus (~26 Ko compressés), et
    seulement son squelette sinon (~3 Ko) : tout précharger coûterait ~800 Ko sur l'accueil. En
    ligne, le titre vole 8 fois sur 8 après 300 ms de survol, 7 sur 8 après 150 ms, 2 sur 8 sans
    survol. Sinon, le nom suit le fondu et le titre garde son entrée habituelle.
  - En changeant de semaine, la nouvelle semaine ne rejoue pas son entrée (titre, chiffres,
    graphiques) : le glissement suffit, deux mouvements pour un clic seraient de trop.
  - Retour arrière du navigateur : pas d'animation (Next.js ne la déclenche pas). Avec « Réduire
    les animations », le changement de page est instantané.
  - Chargement des pages : ancien et nouveau code servis côte à côte en local, Lighthouse en
    alternance, 4 passages chacun. Accueil : 67 à 89 avant, 81 à 94 après. Page produit : 72 à 77
    avant, 61 à 85 après. JS +0,8 Ko. Aucun recul mesurable.
  - Piège de mesure : sur ce PC, un Chrome piloté par script (Puppeteer, Lighthouse) se fige au
    milieu d'une transition quand il utilise la carte graphique, même sur une page vide. Les
    mesures de transition sont donc faites avec `--disable-gpu`.
- **Surligneur, titres, fil de lecture, menu, en-tête, thème** (24/12/2026) :
  - Fil de lecture et titres : CSS seul, liés au défilement (`animation-timeline: scroll()` et
    `view()`), sans script. Ils animent `scale`, `transform` et `opacity`. Les titres sont
    allumés quand ils atteignent les trois quarts de l'écran : ainsi, le dernier titre d'une page
    courte finit lui aussi allumé. Au doigt, pas de révélation : l'effet s'y lit mal. Chaque mot
    est un `span` caché aux lecteurs d'écran, qui lisent le titre entier.
  - Menu : le trait fait 100 px et prend la largeur du lien par `scaleX`. Il est déplacé
    directement dans le DOM, sans état React : un survol ne redessine pas le menu. Avant le
    script, le lien actif garde son trait fixe.
  - En-tête : un seul écouteur de défilement, passif, limité à une lecture par image. Il ne
    change d'avis qu'après 8 px de défilement, donc un tremblement ne le fait pas bouger. Il
    ne se replie jamais près du haut de la page, ni quand le clavier y est (`:focus-within`).
    `scroll-padding-top` empêche l'en-tête de cacher une ancre (`#calcul`) ou l'élément qui
    reçoit le focus.
  - Surligneur : une bande par mot, posée sous le texte, qui s'étire par `scaleX`, l'une après
    l'autre. La première version animait la taille d'un fond (`background-size`) sur toute
    l'expression, ce qui suivait mieux les retours à la ligne. Mais c'était la seule animation
    jouée par le fil principal (audit Lighthouse « animations non composées »), et elle tombait
    pendant l'entrée des graphiques de la page produit : le navigateur recalculait alors, à
    chaque image, le style de tous les éléments animés. Mesure côte à côte, 4 passages chacun :
    blocage médian de la page produit 267 → 560 ms, score 86,5 → 80,5. L'accueil, avec moins
    d'éléments animés, ne bougeait pas. Une animation de quelques mots suffit donc à coûter cher
    si elle tombe au mauvais moment.
  - Deux exceptions assumées à la règle transform/opacité, courtes et jouées au clic seulement :
    l'icône du thème anime le rayon et la position de deux cercles (22 px, 0,6 s) ; le cercle du
    thème anime un `clip-path` sur l'image de la page (0,7 s). Les effets d'un autre site étudié,
    sections inclinées ou déchirées, n'ont pas été repris : ils redessinent de grandes surfaces
    pendant tout le défilement.
  - Pendant le cercle, l'en-tête et la barre des semaines ne sont pas photographiés à part,
    sinon ils changeraient de couleur d'un coup. Les fondus de couleur des liens et des boutons
    (environ 80 à la fois) sont coupés : le cercle fait déjà la transition. Seule l'icône garde
    les siens.
  - Avec « Réduire les animations » : surlignage et titres visibles d'emblée, thème changé d'un
    coup, pas de fil de lecture. Sans les API récentes (navigateurs anciens), même résultat.
  - Vérifié dans Chrome par un script (30 contrôles, ordinateur et téléphone à 390 px) : position
    du trait du menu, repli et retour de l'en-tête, focus, fil proportionnel au défilement, mots
    éteints puis allumés, cercle sans en-tête à part, thème mémorisé, aucun débordement, aucune
    erreur JS.
  - Chargement après correction, ancien et nouveau code servis côte à côte en local, Lighthouse
    en alternance. Page produit, 4 passages : score médian 84 avant, 84,5 après ; blocage 320 et
    334 ms. Accueil, 2 passages : 88,5 et 93,5. Poids +2 Ko. Plus aucune animation non composée.
    Aucun recul mesurable.

## 6. Règles pour les graphiques

- **Un seul axe** par graphique. Pas de double échelle.
- **Pas d'interpolation** : une semaine sans bulletin reste vide. C'est la même règle que dans
  le pipeline.
- **Étiquettes choisies** : on étiquette la médiane, les extrêmes et le seuil, mais pas chaque point.
  Le survol et le tableau donnent le reste.
- **Un tableau à côté de chaque graphique** : tout chiffre est accessible sans souris ni couleur.
- **Lignes de seuil** en pointillé, de couleur secondaire, avec leur valeur écrite.
- **Points de 8 px au moins**, avec une zone de survol de 24 px au moins. Les petites bandes des
  hausses nettes n'en ont pas : elles sont dans un lien vers le produit, et leur résumé est lu
  par les lecteurs d'écran.

## 7. Accessibilité et écrans

- Vrais liens et vrais boutons, utilisables au clavier, avec un contour de focus visible.
- Chaque graphique a une description (`aria-label`) qui résume ce qu'il montre.
- Sur téléphone : les grilles passent sur une colonne. Dans « Tous les produits », le nom et la
  valeur sont sur une ligne, la barre en dessous. Le graphique des régions défile
  horizontalement. Une version verticale est à étudier.
- Cibles tactiles de 44 px minimum.

## 8. Références étudiées

| Référence | Ce qu'on en retient |
|---|---|
| Our World in Data (outil Grapher) | Graphique, tableau et source dans le même cadre. Le lien partagé garde la vue exacte. |
| Journalisme visuel du Financial Times et de Reuters | Fond papier, couleur réservée aux données, graphiques en points pour montrer une dispersion. |
| The Pudding | Le mouvement sert à expliquer une idée, pas à décorer. |
| Suivis de l'inflation alimentaire (Which?, Food Foundation) | Un chiffre en titre, puis la tendance. On répond d'abord, on détaille ensuite. |
| Guide Chrome sur les animations au défilement | CSS natif, détection du support, respect de « Réduire les animations ». |

## 9. Points ouverts

1. **La variation nationale et le prix médian national peuvent se contredire.** Exemple, semaine
   du 30 novembre 2026 : le gombo affiche +29,2 % (médiane des variations régionales). Pourtant,
   son prix médian national ne passe que de 890 à 895 F/kg, car les régions relevées ne sont pas
   les mêmes d'une semaine à l'autre. Sur la page produit, un lecteur qui compare la courbe et le
   chiffre verra l'écart. Deux pistes :
   - (a) calculer la courbe nationale sur les seules régions présentes aux deux dates ;
   - (b) garder la courbe telle quelle et expliquer l'écart sous le graphique.

   **Décidé : (b)**, pour commencer. La courbe reste la médiane des régions relevées chaque
   semaine. Une note sous le graphique explique que la variation affichée compare chaque région
   à elle-même. La piste (a) reste possible plus tard, avec un modèle dbt dédié.
2. ~~Accents des catégories~~ : réglé. Les PDF impriment « FECULENTS » ; la table
   `dbt/seeds/noms_categories.csv` donne « Féculents ».
3. ~~Semaine affichée par défaut~~ : réglé. La dernière semaine comparable, avec un bandeau qui
   explique pourquoi le dernier bulletin ne l'est pas.
4. ~~Menu sur téléphone~~ : réglé sans bouton « Menu ». Les quatre liens tiennent sur une ligne à
   390 px de large, sous le nom du site.

## 10. Qualité

### Référencement

- `sitemap.xml` : les pages fixes, les 41 produits et chaque semaine comparable. La semaine par
  défaut n'y figure pas : son adresse canonique est l'accueil. `robots.txt` autorise tout et
  donne l'adresse du sitemap. L'adresse publique vient de la variable `SITE_URL`.
- Une adresse canonique par page. `/semaines/<semaine par défaut>` pointe vers `/`, et
  `?regions=` ou `?q=` ne créent pas de doublon : ils pointent vers la page sans paramètre.
- Images de partage (1200 × 630), dessinées par Next.js à partir des données : une pour le
  site, une par produit (prix médian, variation, courbe du format en cours). Elles sont
  construites et régénérées comme les pages. Les polices sont dans `site/assets/polices`, au
  format WOFF que l'outil sait lire, avec leur licence SIL Open Font.
- Données structurées `schema.org/Dataset` sur chaque page produit : source (OCPV), période,
  licence (conditions du portail), lien CSV. Elles rendent les historiques trouvables dans
  Google Dataset Search. Le schéma `LocalBusiness` de la liste de contrôle ne s'applique pas :
  le site n'est pas un commerce.

### Sécurité

- En-tête `Content-Security-Policy` en production : scripts, styles, polices, images et requêtes
  ne viennent que du site ; pas d'affichage dans un cadre ; formulaires vers le site seulement.
- Limite : les pages sont statiques, donc sans « nonce » propre à chaque visite. Les scripts
  écrits dans la page (données de Next.js, choix du thème) passent par `'unsafe-inline'`. Ce
  qui reste bloqué, ce sont les scripts venus d'un autre site.

### Tests

- Vitest teste les fonctions pures de `site/src/lib` (34 tests) : calendrier des semaines
  comparables, découpage des courbes (une semaine sans bulletin reste un trou, les deux
  formats ne sont jamais reliés, un prix douteux coupe la courbe), mise en forme compacte des
  données, chiffres et dates. Lancés par `npm test` et par la CI.
- Ils ont trouvé deux défauts, corrigés : une variation de −0,04 % s'écrivait « −0,0 % », et
  « BŒUF » tapé en majuscules ne trouvait pas « bœuf ».
- Les composants sont vérifiés dans un vrai navigateur par des scripts d'interaction (accueil,
  page produit, animations), lancés à la main.

### Performance (Lighthouse, téléphone simulé, médiane de trois mesures)

| Page | Performance | Accessibilité | Bonnes pratiques | SEO | LCP |
|---|---|---|---|---|---|
| Accueil | 83 à 87 | 100 | 100 | 100 | 1,2 s |
| Gombo frais dioula | 82 à 83 | 100 | 100 | 100 | 1,1 s |
| Tous les produits | 96 | 100 | 100 | 100 | 0,9 s |
| Méthode | 92 | 100 | 100 | 100 | 0,9 s |

- L'affichage est rapide partout (LCP autour d'une seconde, aucun décalage de mise en page).
  Ce qui fait baisser la note, c'est le temps de calcul au chargement (TBT), surtout celui de
  React et de Next.js : environ 350 ms même sur la page Méthode, qui n'a presque pas de code à
  elle. Les mesures varient de ±10 points d'un passage à l'autre sur la même machine.
- Gain obtenu : la page produit et la liste ne lisent plus l'adresse avec `useSearchParams`,
  qui obligeait React à redessiner toute la section dans le navigateur.

### Limites connues

- Un produit ou une semaine inconnus répondent 200 à la toute première visite, avec `noindex`,
  puis 404 ensuite. C'est le fonctionnement de Next.js pour les pages construites à la demande :
  la réponse commence avant que la page sache que le produit n'existe pas. Vérifier le produit
  avant de répondre ne change rien (essayé). Les moteurs de recherche ne l'indexent pas.
- Sur téléphone, la courbe est d'abord dessinée à la largeur d'un ordinateur, puis redessinée à
  la bonne largeur juste après le chargement (sa hauteur passe de 400 à 300 px). Comme elle est
  sous la ligne de flottaison, aucun décalage n'est mesuré (CLS 0), mais c'est un calcul en trop.
