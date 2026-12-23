-- slug : identifiant lisible pour l'API (ex. district-d-abidjan)
select distinct on (region_id)
    region_id,
    replace({{ cle('region') }}, ' ', '-') as slug,
    region, ville as derniere_ville_relevee
from {{ ref('stg_prix') }}
order by region_id, semaine_debut desc, region, ville
