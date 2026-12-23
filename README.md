# Observatoire des prix alimentaires en Côte d'Ivoire

Chaque semaine, l'OCPV publie les prix de vente d'une trentaine de produits dans 24 régions
et districts, sous forme de PDF. Ce projet les transforme en données propres, historisées et
testées, pour les journalistes, les ONG et les organisations gouvernementales.

```mermaid
flowchart LR
    A[Portail<br>PDF hebdomadaires] -->|ingestion Python| B[(brut<br>PDF + prix tels quels)]
    B -->|dbt| C[staging<br>noms harmonisés]
    C -->|dbt| D[marts<br>faits, dimensions, indicateurs]
    D --> E[API et site<br>étape 2]
```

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

Relancer ces commandes ne crée aucun doublon : seuls les nouveaux bulletins sont téléchargés.

| Commande | Rôle |
|---|---|
| `python -m ingestion telecharger --tout` | retélécharge tout, pour repérer un bulletin corrigé sous le même lien |
| `python -m ingestion importer DOSSIER` | charge des PDF déjà téléchargés |
| `python -m ingestion rejouer` | relit les PDF stockés, après une correction du code |
| `pytest` | tests Python |

Sans réseau : `python -m tests.repliques demo_pdf`, puis `python -m ingestion importer demo_pdf`.
**Quatre de ces sept bulletins ont des prix fictifs.** Videz ensuite la base
(`docker compose down -v`) avant de charger les vrais.

## Les tables utiles (schéma `analytique`)

- `fct_prix` : une ligne par semaine, produit et région, avec un indicateur `suspect`
- `indicateurs_hebdo` : variation sur 4 semaines, écart aux autres régions, alerte
- `dim_produit`, `dim_region`, `dim_semaine` (les semaines sans bulletin y restent visibles)

## Choix techniques

- **Position plutôt que rang.** Dans le texte brut du PDF, les cases vides disparaissent. Chaque
  nombre est donc rattaché à sa colonne par ses coordonnées.
- **Le PDF est stocké en base.** Si l'extraction s'améliore, on rejoue tout sans dépendre du site.
- **Un bulletin douteux est mis de côté en entier**, avec le motif, plutôt que chargé à moitié.
- **Tables recalculées en entier.** Sur environ 230 000 prix simulés, dbt met moins de 30 secondes :
  l'incrémental ajouterait de la complexité sans gain.
- **GitHub Actions plutôt qu'Airflow** : une tâche par semaine ne justifie pas un serveur dédié.
- **Harmonisation par fichiers CSV versionnés** (`dbt/seeds/`). Un nom inconnu déclenche un avertissement.

## Limites connues

- Le format a changé : gros/détail en janvier 2024, min/max/moyen en 2025 et 2026.
  Les deux séries ne sont jamais comparées entre elles.
- Le « prix moyen » publié semble être le milieu entre min et max, arrondi.
- Des semaines manquent sur le portail : la variation reste alors vide.
- Un prix `suspect` est très éloigné des autres régions, ou c'est un moyen publié alors que la
  case min (ou max) est vide dans le PDF. Il peut être faux ou bien réel ; il n'est jamais effacé.
- Si un test dbt bloquant échoue sur `fct_prix`, les indicateurs ne sont pas recalculés, mais
  `fct_prix` contient déjà les nouvelles données : à vérifier avant usage.

## Mettre en ligne gratuitement

1. Créer une base PostgreSQL sur Neon.
2. Dans GitHub, *Settings > Secrets and variables > Actions*, ajouter `PGHOST`, `PGUSER`,
   `PGPASSWORD` et `PGDATABASE`.
3. Lancer « mise à jour des prix » à la main depuis l'onglet *Actions*. Elle tournera ensuite
   chaque lundi et jeudi.

## Sources et droits

Données : Office d'aide à la Commercialisation des Produits Vivriers (OCPV), publiées par la
Direction Générale de l'Économie de Côte d'Ivoire, www.economie-ivoirienne.ci
([conditions d'utilisation](https://www.economie-ivoirienne.ci/conditions-utilisation)).
Projet non commercial et indépendant. Les noms harmonisés, les variations, les alertes et les
marques « suspect » sont des calculs de ce projet, pas des données officielles.
