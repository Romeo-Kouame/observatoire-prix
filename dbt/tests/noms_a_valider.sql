-- Noms absents des tables de correspondance : à ajouter dans dbt/seeds/
{{ config(severity='warn', store_failures=true) }}
select 'produit' as genre, produit as nom, count(distinct semaine_debut) as nb_semaines
from {{ ref('stg_prix') }} where not produit_connu group by 2
union all
select 'region', region, count(distinct semaine_debut)
from {{ ref('stg_prix') }} where not region_connue group by 2
union all
select 'categorie', categorie, count(distinct semaine_debut)
from {{ ref('stg_prix') }} where not categorie_connue group by 2
