# Observatoire des prix alimentaires en Côte d'Ivoire

Chaque semaine, l'OCPV publie les prix de vente d'une trentaine de produits dans 24 régions
et districts, sous forme de PDF. Ce projet les transforme en données propres, historisées et
testées, pour les journalistes, les ONG et les organisations gouvernementales.

```mermaid
flowchart LR
    A[Portail<br>PDF hebdomadaires] -->|ingestion Python| B[(brut<br>PDF + prix tels quels)]
    B -->|dbt| C[staging<br>noms harmonisés]
    C -->|dbt| D[marts<br>faits, dimensions, indicateurs]
    D -->|lecture seule| E[API Django<br>JSON et CSV]
    E --> F[site<br>étape 3]
```

Le site public (parcours, écrans, couleurs, animations) est décrit dans [docs/site.md](docs/site.md).

## Démarrer

Il faut Docker et Python 3.11 à 3.13.

```bash
python -m venv .venv
.venv\Scripts\activate            # Windows ; sinon : source .venv/bin/activate
pip install -r requirements.txt
docker compose up -d --wait       # PostgreSQL sur le port 5433

python -m ingestion telecharger   # récupère tous les bulletins (plusieurs minutes)
dbt build --project-dir dbt --profiles-dir dbt
python -m ingestion etat          # quels bulletins sont passés, lesquels posent problème
```

Le rôle `api_lecture` est créé au premier démarrage du conteneur. Sur un volume plus ancien :
`psql -h localhost -p 5433 -U obs -d obs -f api/role_lecture.sql`.

Relancer ces commandes ne crée aucun doublon : seuls les nouveaux bulletins sont téléchargés.

| Commande | Rôle |
|---|---|
| `python -m ingestion telecharger --tout` | retélécharge tout, pour repérer un bulletin corrigé sous le même lien |
| `python -m ingestion importer DOSSIER` | charge des PDF déjà téléchargés |
| `python -m ingestion rejouer` | relit les PDF stockés, après une correction du code |
| `python -m ingestion rejouer --erreurs` | relit seulement les bulletins écartés : sans prix en base, rien n'est effacé |
| `pytest tests` | tests de l'ingestion |
| `pytest api/prix` | tests de l'API, après `dbt build` (ils lisent les tables construites) |
| `pytest api/pilotage` | tests de l'admin local, après `dbt build` |
| `ruff check .` | vérification du code Python (variables inutilisées, imports, pièges courants), aussi lancée par la CI |
| `python api/manage.py runserver` | API sur http://localhost:8000/api/v1/ |

Sans réseau : `python -m tests.repliques demo_pdf`, puis `python -m ingestion importer demo_pdf`.
**Quatre de ces sept bulletins ont des prix fictifs.** Videz ensuite la base
(`docker compose down -v`) avant de charger les vrais.

## Les tables utiles (schéma `analytique`)

- `fct_prix` : une ligne par semaine, produit et région, avec un indicateur `suspect`
- `indicateurs_hebdo` : variation sur 4 semaines, écart aux autres régions, alerte
- `dim_produit`, `dim_region`, `dim_semaine` (les semaines sans bulletin y restent visibles)

## API

Lecture seule, sans compte, en JSON. Documentation interactive : `/api/v1/docs/`.

| Adresse | Contenu |
|---|---|
| `/api/v1/produits/`, `/regions/`, `/semaines/` | listes de référence ; le slug sert de filtre |
| `/api/v1/prix/?produit=&region=&du=&au=` | historique paginé (`page`, `taille` ≤ 5 000) ; `&format=csv` pour un export |
| `/api/v1/comparaison/?produit=&semaine=` | toutes les régions pour une semaine, du moins cher au plus cher |
| `/api/v1/alertes/?semaine=` | alertes régionales : hausses d'au moins 25 % sur 4 semaines, et `prix_comparables` |
| `/api/v1/tendances/?semaine=` ou `?produit=` | vue nationale : tous les produits d'une semaine, ou l'historique d'un produit |
| `/api/v1/sante/` | fraîcheur : `en_retard` si aucun bulletin depuis plus de 21 jours |

Chaque réponse porte la source et l'avertissement « nos calculs, pas des chiffres officiels ».

Deux niveaux d'alerte, tous deux calculés par ce projet :
- **régionale** : un prix en hausse d'au moins 25 % sur 4 semaines dans une région (environ 60
  par semaine, trop pour une page d'accueil) ;
- **nationale** : la médiane des variations région par région atteint +15 %, sur au moins 5
  régions comparables (environ 2 produits par semaine, aucun certaines semaines). On ne compare
  pas deux médianes, car le nombre de régions change d'un bulletin à l'autre : une région chère
  absente il y a 4 semaines créerait une fausse hausse.

Le site public peut appeler l'API depuis le navigateur : son adresse se règle dans la variable
`API_ORIGINES` (par défaut `http://localhost:3000`).
`prix_comparables` à 0 signifie que le bulletin d'il y a 4 semaines manque : l'absence d'alerte
ne dit alors rien. C'est le cas de la semaine du 7 décembre 2026.

## Admin local (vérifications et lancements)

Une interface pour tout piloter sans terminal, **sur votre poste seulement** (jamais déployée) :

```bash
python api/manage.py migrate --settings=config.settings_admin          # une fois
python api/manage.py createsuperuser --settings=config.settings_admin  # une fois
python api/manage.py runserver --settings=config.settings_admin        # http://127.0.0.1:8000/
```

- **Tableau de bord** : dernier bulletin, bulletins écartés, prix et noms à vérifier, alertes de
  la semaine, et quatre boutons (mettre à jour, reconstruire les tables, rejouer les PDF, lancer
  les tests). Une seule commande à la fois, journal en direct, historique des lancements.
- **Prix suspects** : extrait du PDF avec la case encadrée, puis un verdict (`conforme`,
  `aberrant`, `lecture_fausse`) écrit dans `dbt/seeds/verifications_prix.csv`.
- **Noms en attente** : la page du PDF où le nom apparaît, puis le nom retenu, écrit dans
  `dbt/seeds/noms_*.csv`.

Les décisions vont dans les CSV, pas en base : relire `git diff dbt/seeds`, reconstruire, puis
commiter. Les comptes et l'historique des lancements restent dans `api/admin_local.sqlite3`.

## Choix techniques

- **Position plutôt que rang.** Dans le texte brut du PDF, les cases vides disparaissent. Chaque
  nombre est donc rattaché à sa colonne par ses coordonnées.
- **Le PDF est stocké en base.** Si l'extraction s'améliore, on rejoue tout sans dépendre du site.
- **Un bulletin douteux est mis de côté en entier**, avec le motif, plutôt que chargé à moitié.
- **Tables recalculées en entier.** Sur environ 230 000 prix simulés, dbt met moins de 30 secondes :
  l'incrémental ajouterait de la complexité sans gain.
- **GitHub Actions plutôt qu'Airflow** : une tâche par semaine ne justifie pas un serveur dédié.
- **Harmonisation par fichiers CSV versionnés** (`dbt/seeds/` : produits, régions, catégories).
  Un nom inconnu déclenche un avertissement.
- **dbt possède les tables, Django les lit.** Les modèles Django sont `managed = False` : aucune
  migration ne touche le schéma `analytique`.
- **Un rôle PostgreSQL en lecture seule pour l'API** (`api_lecture`), à qui dbt donne le droit
  `select` sur les tables à chaque construction. Même une faille dans l'API ne pourrait ni écrire,
  ni lire le schéma `brut`. Un test le vérifie.
- **Admin Django avec le thème Unfold, en local seulement.** Ses réglages sont à part
  (`config.settings_admin`) et la production ne les charge jamais. Il lit les tables dbt avec le
  rôle propriétaire (il faut les PDF de `brut`) mais n'écrit jamais en base : ses décisions vont
  dans les CSV versionnés, comme les noms. Django refuse les clés composées dans l'admin, d'où
  deux petites tables dbt à clé simple (`prix_a_verifier`, `noms_en_attente`), sans droit pour
  le rôle de l'API.
- **Slugs lisibles dans les adresses** (`/prix/?produit=riz-local-blanchi`), uniques et testés par dbt.
- **Mesuré en local** sur le produit le plus fourni (2 195 prix) : historique complet en 134 ms
  (médiane) en JSON, 203 ms en CSV. Pas d'index ajouté, ce n'est pas nécessaire à ce volume.
- **Protections** : un nombre de requêtes limité par adresse IP (`API_LIMITE`, 60 par minute par
  défaut), une heure de cache HTTP avec ETag, navigateur et CDN compris (les données changent une
  fois par semaine), export CSV plafonné à 20 000 lignes, erreurs en JSON sans détail technique.

## Validation sur les vrais bulletins (décembre 2026)

- 97 bulletins publiés de janvier 2024 à décembre 2026 : tous chargés (157 599 prix).
- Chaque cause de rejet a été vérifiée dans le PDF, puis corrigée avec un test qui reproduit le
  cas : fonds de cellule pris pour des bordures, séparateurs de milliers, case min vide, bloc
  de lignes recopié à l'identique, traits de tableaux voisins alignés ensemble (ci-dessous).
- 20 prix tirés au hasard (10 par format) ont été comparés à l'image du PDF : 20 conformes
  (valeur, région, type de prix et produit).
- Les bulletins du 4 mai et du 23 novembre 2026 ont d'abord été écartés. Premier diagnostic,
  faux : « une bordure manque dans le PDF ». La bordure existe. Pour retrouver les cases,
  pdfplumber aligne les traits verticaux distants de 3 pt au plus, de proche en proche, sur toute
  la page. En page 6, quatre tableaux ont une colonne des noms qui finit entre 219 et 226 pt :
  leurs traits étaient ramenés à 222 pt, trop loin du dernier tableau pour fermer sa case
  « Prix mini ». Le contrôle « aucun nombre perdu » bloquait ces bulletins ; rien de faux n'était
  chargé. Correction : chaque tableau est relu seul, sur la page rognée à son cadre. Réduire la
  tolérance aurait changé la lecture de tous les bulletins sans savoir comment.
- Vérification de cette correction : les 95 autres bulletins redonnent exactement les mêmes prix ;
  dans les 2 récupérés, les 57 prix du tableau en cause et 10 relevés tirés au hasard (30 prix)
  sont conformes à l'image du PDF.

## Limites connues

- Le format a changé : gros/détail jusqu'au bulletin du 5 août 2024, min/max/moyen à partir de
  celui du 10 février 2025. Le portail n'a aucun bulletin entre les deux : la date exacte du
  changement est inconnue. Les deux séries ne sont jamais comparées entre elles.
- Le « prix moyen » publié n'est pas le milieu entre min et max : ce n'est le cas que pour 53 %
  des 18 590 triplets où min < max (à 5 F près). C'est sans doute une moyenne des relevés de la
  semaine. Quand le max est manifestement une faute de frappe (maïs à 4 000 au lieu de 400 dans
  le Tonkpi, 2025), le moyen vaut d'ailleurs (2 × min + max) ÷ 3.
- Des semaines manquent sur le portail : la variation reste alors vide.
- Un prix `suspect` est très éloigné des autres régions, ou c'est un moyen publié alors que la
  case min (ou max) est vide dans le PDF. Il peut être faux ou bien réel ; il n'est jamais effacé.
  Après lecture du PDF, un verdict est noté dans `dbt/seeds/verifications_prix.csv` :
  `conforme` (il redevient normal et peut déclencher une alerte), `aberrant` (il reste suspect)
  ou `lecture_fausse` (toute la semaine est retirée jusqu'à la correction de l'extraction, comme
  un bulletin en erreur). Un verdict ne vaut que pour la valeur vue : si un rejeu change le prix,
  il tombe et un test le signale.
- Si un test dbt bloquant échoue sur `fct_prix`, les indicateurs ne sont pas recalculés, mais
  `fct_prix` contient déjà les nouvelles données : à vérifier avant usage.

## Mise en ligne

Tout est gratuit. La base est sur **Neon** ; l'API et le site sont sur **Vercel**, dans la région
de Francfort (`fra1`), à côté de la base. La mise à jour passe par **GitHub Actions**.

- **Neon** : PostgreSQL géré, gratuit sans date de fin. La base gratuite de Render, elle, est
  supprimée après 30 jours. Neon s'endort après 5 minutes sans requête et n'offre que 100 heures
  de calcul par mois.
- **L'API sur Vercel plutôt que sur Render** : le Render gratuit s'endort après 15 minutes et met
  environ une minute à se réveiller. Vercel lance Django à la demande (`api/vercel.json`).
- **Le CDN protège le quota de Neon.** Les réponses portent `s-maxage=3600` : Vercel les garde une
  heure, puis sert encore l'ancienne réponse pendant qu'il en cherche une neuve. Si l'API ou la
  base tombe, il la sert jusqu'à une journée. Sans ce cache, chaque visite réveillerait la base.
- **Deux adresses Neon.** L'ingestion, dbt et les sauvegardes utilisent l'adresse directe. L'API
  passe par le répartiteur de connexions de Neon (`-pooler`), fait pour des fonctions lancées et
  arrêtées à la demande. L'API s'y connecte avec le rôle `api_lecture`, qui ne lit que le schéma
  `analytique`.

### Procédure

Les accès vivent dans `.env.deploiement`, à la racine et hors de Git. `outils/deployer.py` les
passe aux outils par leur entrée standard : aucun mot de passe sur une ligne de commande ni à
l'écran.

1. Créer un projet Neon et coller son adresse directe dans `.env.deploiement` :
   `NEON_URL=postgresql://...`.
2. Lancer `python outils/deployer.py preparer`. Il crée le mot de passe de `api_lecture` et la clé
   Django. Sur Vercel, cette clé est obligatoire : sans elle, l'API refuse de démarrer, au lieu
   de tourner avec la clé de développement écrite dans le code.
3. Lancer `python outils/deployer.py neon`. Il copie le schéma `brut` de la base locale, PDF
   compris, avec `pg_dump` puis `pg_restore` (on ne retélécharge rien : règle 8). Il crée ensuite
   `api_lecture`, lance `dbt build` sur Neon et compare les comptages des deux bases. Il refuse
   d'écraser un schéma `brut` déjà présent.
4. Lancer `python outils/deployer.py tester-api`. Les tests de l'API tournent contre Neon, par le
   répartiteur, avec le rôle `api_lecture`.
5. Se connecter à Vercel (`npx vercel login`). Lier `api/` et `site/` à deux projets
   (`vercel link`). Lancer `deployer.py vercel-api`, puis déployer l'API. Noter les adresses dans
   `API_PROD` et `SITE_PROD`, puis lancer `deployer.py vercel-site` et déployer le site.
6. Lancer `python outils/deployer.py github` pour les secrets des workflows, puis activer
   « mise à jour des prix » et « surveillance ».

### Discrétion en attendant l'accord de l'OCPV

- Le site est en ligne mais caché aux moteurs de recherche : balise `noindex`, en-tête
  `X-Robots-Tag` et `robots.txt` sans plan du site. `SITE_INDEXABLE=1` lève le tout, au prochain
  déploiement.
- Les adresses de production ne figurent pas dans le dépôt. Les workflows les lisent dans des
  secrets, que GitHub masque dans les journaux publics.
- Les déploiements se font depuis la ligne de commande, sans liaison Git
  (`"git": {"deploymentEnabled": false}` dans les deux `vercel.json`). Sur un dépôt public,
  l'intégration GitHub de Vercel afficherait l'adresse de production à côté de chaque commit. Un
  changement de code demande donc un `vercel deploy --prod`. Les nouvelles données n'en demandent
  pas : l'API lit Neon en direct, et le site revérifie l'API chaque heure.

### Mises à jour, sauvegardes et surveillance

- **Mise à jour des prix** (`hebdomadaire.yml`), le lundi et le jeudi : téléchargement des
  nouveaux bulletins, puis `dbt build` sur Neon.
- **Après une correction du code de lecture**, le workflow ne relit pas les bulletins déjà
  connus. On rejoue d'abord tout en local pour vérifier que les bulletins déjà chargés redonnent
  les mêmes prix, puis `python outils/deployer.py rejouer-neon` relit sur Neon ceux qui sont en
  erreur, lance `dbt build` et compare les comptages des deux bases.
- **Sauvegarde**, chaque lundi : `pg_dump` du schéma `brut`, le seul qu'on ne peut pas
  reconstruire (dbt refait le reste à partir de `brut` et des seeds). L'historique gratuit de
  Neon ne remonte que 6 heures. La copie est restaurée dans une base vide, et ses comptages sont
  comparés à ceux de Neon : une sauvegarde jamais relue ne prouve rien. Elle est gardée 90 jours
  dans les artefacts GitHub. Le dépôt étant public, tout compte GitHub peut la télécharger, mais
  elle ne contient que des données déjà publiques, sans rôle ni mot de passe.
- **Surveillance** (`surveillance.yml`), chaque matin : l'API répond-elle, les données ont-elles
  moins de 21 jours, le site répond-il ? En cas d'échec, GitHub envoie un mail.
- **Limite** : GitHub suspend les tâches planifiées d'un dépôt public après 60 jours sans
  commit. Il faut alors les réactiver dans l'onglet *Actions*.
- **Dépendances** (`.github/dependabot.yml`) : Dependabot propose chaque mois, par pull request,
  les mises à jour des paquets Python, du site et des actions GitHub. Les mises à jour mineures
  sont groupées, pour une seule PR par écosystème. Rien n'est fusionné automatiquement : la CI
  tourne sur chaque PR, et on fusionne à la main. Les alertes de sécurité sont actives à part.

## Sources et droits

Données : Office d'aide à la Commercialisation des Produits Vivriers (OCPV), publiées par la
Direction Générale de l'Économie de Côte d'Ivoire, www.economie-ivoirienne.ci
([conditions d'utilisation](https://www.economie-ivoirienne.ci/conditions-utilisation)).
Projet non commercial et indépendant. Les noms harmonisés, les variations, les alertes et les
marques « suspect » sont des calculs de ce projet, pas des données officielles.
