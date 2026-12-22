select distinct on (region_id) region_id, region, ville as derniere_ville_relevee
from {{ ref('stg_prix') }}
order by region_id, semaine_debut desc, region, ville
