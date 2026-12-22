-- Libellé et catégorie du bulletin le plus récent
select distinct on (produit_id) produit_id, produit, categorie, section
from {{ ref('stg_prix') }}
order by produit_id, semaine_debut desc, produit, categorie
