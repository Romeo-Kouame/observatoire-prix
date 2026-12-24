# Fiche portfolio : Observatoire des prix alimentaires en Côte d'Ivoire

Ce document sert de base à la page du projet sur mon portfolio et à mes entretiens. Il suit la
structure de mes autres études de cas : fiche, problème, solution, résultat, construction.
Tous les chiffres sont mesurés et datés de décembre 2026.

## Fiche du projet

| Champ | Contenu |
|---|---|
| Catégorie | Data |
| Domaine | Données publiques, alimentation |
| Description | Pipeline de données qui transforme les bulletins PDF hebdomadaires des prix vivriers en données historisées, testées et comparables, avec un site public et une API |
| Pour qui | Journalistes, ONG, organisations gouvernementales |
| Rôle | Seul développeur : extraction, modèle de données, qualité, orchestration, API, site, mise en ligne |
| Stack data | Python, pdfplumber, PostgreSQL, dbt, GitHub Actions, Neon, Docker, pytest |
| Exposition des données | Django REST Framework, Next.js, React, Tailwind CSS, Vercel |
| Date | Décembre 2026 |
| Statut | En ligne en accès restreint ; ouverture publique après l'accord de l'OCPV |
| Code | https://github.com/Romeo-Kouame/observatoire-prix |
| Site | Adresse ajoutée ici après l'accord de l'OCPV |

Sous-titre proposé pour la carte du portfolio : « Pipeline de données : des PDF publics aux
prix comparables ».

**À ne pas oublier.** Tant que l'OCPV n'a pas répondu, le bouton « Voir le projet » pointe vers
le dépôt GitHub, jamais vers l'adresse du site en ligne.

## 1. Le problème

Chaque semaine, l'OCPV (Office d'aide à la Commercialisation des Produits Vivriers) publie les
prix d'une trentaine de produits dans 24 régions, sous forme de bulletin PDF. Pour savoir si la
tomate a augmenté en un mois, ou si le maïs coûte plus cher à Bouaké qu'à Odienné, il faut
ouvrir des dizaines de PDF et recopier les chiffres à la main. Le nombre de régions, leur ordre
et leurs noms changent d'un bulletin à l'autre, et le format des prix a changé en 2025.
L'application officielle montre les prix du moment, pas leur histoire.

## 2. La solution

Un pipeline lit chaque bulletin, rattache chaque prix à sa colonne par sa position dans la page
et met de côté tout bulletin dont un seul nombre se perd. Les prix bruts sont conservés tels
quels, PDF compris. dbt harmonise les noms, construit un modèle en étoile (faits et
dimensions), marque les prix douteux sans jamais les corriger et calcule les variations sur
4 semaines et les alertes de hausse. Une API Django en lecture seule sert ces tables en JSON et
en CSV, et un site Next.js les présente : « Quoi de neuf cette semaine ? », l'historique de
chaque produit, la comparaison entre régions et l'export. La mise à jour tourne seule le lundi
et le jeudi, avec une sauvegarde testée par restauration et une surveillance quotidienne.

## 3. Le résultat

- 97 bulletins publiés de janvier 2024 à décembre 2026 : tous chargés, soit 157 599 prix. Deux
  ont d'abord été écartés plutôt que chargés à moitié, puis récupérés une fois la cause comprise.
- 20 prix tirés au hasard comparés à l'image du PDF : 20 conformes.
- 168 tests automatiques : 81 en Python (ingestion, API, admin), 53 dans dbt (48 tests de
  données et 5 tests unitaires), 34 tests du site. Ils tournent à chaque push dans GitHub Actions,
  avec ruff, qui vérifie le code Python. Dependabot propose chaque mois les mises à jour des
  dépendances.
- Hébergement gratuit, coût de fonctionnement nul.
- Lighthouse mobile : accessibilité 100, bonnes pratiques 100.

## 4. Comment je l'ai construit

### La stack data, et pourquoi

| Étape | Outil | Pourquoi |
|---|---|---|
| Collecte | Python, requests, BeautifulSoup | Repérer les nouveaux bulletins sur le portail, avec une pause entre deux téléchargements |
| Extraction | pdfplumber | Il donne la position de chaque mot et de chaque trait : chaque prix est rattaché à sa colonne par ses coordonnées. Dans le texte brut du PDF, les cases vides disparaissent et un prix glisse de colonne |
| Stockage | PostgreSQL (Neon en ligne) | Schéma `brut` : PDF et prix tels que lus, jamais modifiés, pour tout rejouer sans retélécharger. Schéma `analytique` : construit par dbt. Chargement par `COPY`, un bulletin par transaction : jamais de bulletin à moitié chargé |
| Transformation | dbt | Couches staging, intermediate et marts ; modèle en étoile (`fct_prix`, dimensions produit, région, semaine) et indicateurs. Toute la logique est en SQL, versionnée et testée au même endroit |
| Référentiels | Seeds dbt (CSV versionnés) | Correspondance des noms de produits et de régions, verdicts sur les prix douteux : chaque décision passe par une revue Git |
| Qualité | Tests dbt, contrôles à l'ingestion | 48 tests de données et 5 tests unitaires à chaque construction ; bulletin rejeté en entier si un nombre se perd ; prix aberrants marqués `suspect`, jamais corrigés |
| Tests du pipeline | pytest, reportlab | Des PDF fabriqués reproduisent chaque piège rencontré dans les vrais bulletins (23 tests) |
| Orchestration | GitHub Actions | Mise à jour le lundi et le jeudi, sauvegarde de `brut` restaurée et vérifiée chaque lundi, surveillance quotidienne, tests à chaque push |
| Infrastructure | Neon, Docker | Neon : PostgreSQL gratuit et sans date de fin (la base gratuite de Render est supprimée après 30 jours). Docker : la base des tests en CI et la restauration des sauvegardes |

### Ce que je n'ai pas utilisé, et pourquoi

- **Airflow ou Dagster** : deux exécutions par semaine ne justifient pas un serveur
  d'orchestration à maintenir.
- **Spark ou pandas** : 157 599 prix tiennent largement dans PostgreSQL. Le SQL de dbt garde
  toute la logique au même endroit, testée.
- **Un entrepôt cloud (BigQuery, Snowflake)** : payant et surdimensionné pour ce volume.
- **Des modèles dbt incrémentaux** : le recalcul complet prend environ une minute, tests
  compris. L'incrémental ajouterait des cas à tester sans gain.

### Ce qui expose les données

- **Django REST Framework** pour l'API, en lecture seule. dbt possède les tables et Django les
  lit (`managed = False`). L'API se connecte avec un rôle PostgreSQL qui ne peut lire que le
  schéma `analytique` : même une faille ne pourrait ni écrire ni lire les données brutes.
- **Admin Django (thème Unfold), en local seulement.** Elle sert à valider un nom ou un prix
  douteux en montrant l'extrait du PDF. Les décisions vont dans les seeds, pas en base.
- **Next.js, React et Tailwind CSS** pour le site, rendu côté serveur et revalidé chaque heure.
- **Vercel**, gratuit. Neon s'endort après 5 minutes et n'offre que 100 heures de calcul par
  mois : le cache du CDN garde les réponses une heure et les sert encore si l'API tombe.

### Le parcours d'une donnée

1. Le lundi et le jeudi, GitHub Actions lance le téléchargement des nouveaux bulletins, avec une
   pause entre deux téléchargements pour ménager le portail.
2. Le PDF est stocké en base, puis lu : la date fait foi dans le PDF, pas dans le nom du fichier.
3. Chaque nombre est rattaché à sa colonne par ses coordonnées. Le contrôle « aucun nombre
   perdu » rejette le bulletin entier en cas d'écart, avec le motif.
4. dbt harmonise les noms de produits et de régions, puis construit les faits et dimensions.
5. Les prix très éloignés des autres régions sont marqués `suspect`, jamais effacés.
6. dbt calcule les variations sur 4 semaines, l'écart aux autres régions et les alertes, puis
   lance ses 53 tests.
7. L'API sert les nouvelles tables et le site les affiche à sa prochaine revalidation.

### L'architecture

```mermaid
flowchart LR
    A[Portail<br>PDF hebdomadaires] -->|Python, pdfplumber| B[(brut<br>PDF + prix lus)]
    B -->|dbt| C[staging<br>noms harmonisés]
    C -->|dbt| D[marts<br>faits, dimensions, indicateurs]
    D -->|rôle lecture seule| E[API Django<br>JSON et CSV]
    E --> F[Site Next.js]
    G[GitHub Actions<br>lundi et jeudi] -.-> A
```

### Les difficultés

- **Des PDF sortis de Word.** Les fonds de cellule ressemblent à des bordures, certains prix
  sont imprimés « 4 000 », des cases min sont vides alors que max et moyen sont imprimés, et des
  blocs de poissons sont recopiés dans la mauvaise section. Chaque cas a été vérifié dans le PDF
  puis couvert par un test qui le reproduit.
- **Deux formats de prix incomparables.** Gros et détail jusqu'en août 2024, min, max et moyen
  à partir de février 2025, sans bulletin entre les deux. Les deux séries ne sont jamais
  comparées, et même l'animation du site ne les enchaîne pas.
- **Une hypothèse fausse.** J'ai d'abord cru que le prix moyen était le milieu entre min et max.
  Les données montrent que c'est vrai dans 53 % des cas seulement : c'est sans doute une moyenne
  des relevés. Je n'ai rien recalculé.
- **Un diagnostic trop rapide.** Deux bulletins étaient écartés, et j'avais conclu à une bordure
  manquante dans le PDF. En relevant les traits un par un, la bordure était bien là : la
  bibliothèque aligne les traits proches sur toute la page, et quatre tableaux voisins se
  gênaient. Relire chaque tableau seul a récupéré les deux bulletins, sans changer un seul prix
  des 95 autres, ce que j'ai vérifié avant de conclure.
- **Trop d'alertes.** Une hausse de 25 % sur 4 semaines dans une région donne environ 60 alertes
  par semaine. J'ai ajouté une alerte nationale (médiane des variations région par région à
  +15 %, sur au moins 5 régions comparables), qui en donne environ 2. Comparer deux médianes
  aurait créé de fausses hausses, car le nombre de régions change d'une semaine à l'autre.
- **Un hébergement gratuit qui s'endort.** Le cache du CDN protège le quota de Neon et sert
  encore les données si la base est indisponible.
- **La discrétion.** Le site est en ligne mais caché aux moteurs de recherche en attendant
  l'accord de l'OCPV. Le dépôt étant public, ses adresses n'apparaissent nulle part dans le code,
  et le déploiement se fait en ligne de commande, sans liaison Git.
- **Des animations trop coûteuses.** Lighthouse a montré un blocage de 3,8 s sur mobile. Ma
  première idée sur la cause était fausse : j'ai mesuré sur le site en ligne plutôt que de
  deviner. Animer des calques HTML au lieu des éléments SVG l'a ramené à 1,1 s.

## 5. L'expérience que j'en tire

- **Regarder la donnée avant d'écrire du code.** Plusieurs certitudes de départ étaient fausses
  (le prix moyen, la fiabilité des noms de fichiers). Seule la lecture des vrais PDF les a
  révélées.
- **Refuser plutôt que charger faux.** Un bulletin douteux est mis de côté en entier. Un prix
  aberrant est marqué, jamais corrigé. Pour un journaliste, une donnée absente vaut mieux qu'une
  donnée fausse.
- **Chaque bug devient un test.** Les cas rencontrés dans les vrais PDF sont reproduits dans des
  PDF de test : une régression se voit tout de suite.
- **Mesurer avant d'optimiser.** Sur la performance du site comme sur le volume de données, les
  chiffres ont souvent contredit mon intuition.
- **Dire ce qui n'est pas prouvé.** Le site affiche la source, précise que les alertes sont des
  calculs et non des chiffres officiels, et signale les semaines où la comparaison est
  impossible.

## 6. Ce que ce projet ajoute à mon profil

Mon portfolio montre surtout des applications web et mobiles. Ce projet est le premier qui
appuie la mention « Big Data & IA » et vise un poste de data engineer.

| Déjà dans mon profil | Nouveau avec ce projet |
|---|---|
| Python, Django, Django REST Framework | Extraction de tableaux PDF par coordonnées (pdfplumber) |
| PostgreSQL | Modélisation en étoile, schémas `brut` et `analytique`, rôles en lecture seule |
| React, Next.js, Tailwind CSS | dbt : modèles, tests de données, tests unitaires, seeds |
| Git, Docker, Vercel | Orchestration avec GitHub Actions, ingestion idempotente |
| | Qualité des données : contrôles, rejet de bulletin, marquage des prix douteux |
| | Sauvegarde vérifiée par restauration, surveillance quotidienne |
| | PostgreSQL serverless (Neon), cache CDN, pare-feu applicatif (WAF) |
| | Mesure de performance (Lighthouse) et accessibilité des graphiques |

## 7. Comment j'ai travaillé

J'ai développé ce projet avec Claude Code, un assistant de programmation, qui apparaît comme
co-auteur dans l'historique Git. J'ai pris les décisions : périmètre, règles de qualité, noms à
harmoniser, seuils d'alerte, hébergement, design. J'ai aussi vérifié les résultats sur les vrais
PDF et validé chaque étape avant la suivante.

## 8. Questions d'entretien probables

- **Pourquoi dbt plutôt que des scripts SQL ?** Les tests de données, l'ordre de construction
  calculé à partir des dépendances, les seeds versionnés et la documentation viennent avec.
- **Pourquoi pas Airflow ?** Deux tâches par semaine. GitHub Actions suffit, sans serveur à
  maintenir.
- **Pourquoi pas de modèle incrémental ?** Le recalcul complet prend environ une minute, tests
  compris, sur les 157 599 prix. L'incrémental ajouterait des cas à tester sans gain.
- **Comment garantis-tu la qualité ?** Trois niveaux : contrôles à l'ingestion (rejet du
  bulletin entier), 53 tests dbt à chaque construction, et un contrôle manuel par échantillon
  (20 prix sur 20 conformes).
- **Que se passe-t-il si le format du PDF change ?** Le contrôle « aucun nombre perdu » bloque
  le bulletin et note le motif. Après correction du code, `rejouer` relit les PDF stockés en
  base.
- **Relancer le pipeline crée-t-il des doublons ?** Non : seuls les nouveaux bulletins sont
  téléchargés, et les tables sont reconstruites à partir de `brut`.
- **Comment l'API est-elle protégée ?** Un rôle PostgreSQL en lecture seule, un nombre de
  requêtes limité par adresse IP dans Django et dans le pare-feu de Vercel, un cache HTTP d'une
  heure et un export CSV plafonné à 20 000 lignes.
