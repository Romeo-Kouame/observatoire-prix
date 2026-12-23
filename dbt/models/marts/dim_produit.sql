-- Libellé et catégorie du bulletin le plus récent.
-- slug : identifiant lisible pour l'API (ex. riz-local-blanchi), tiré de la même clé de
-- comparaison que les tables de correspondance.
select distinct on (produit_id)
    produit_id,
    replace({{ cle('produit') }}, ' ', '-') as slug,
    produit, categorie, section
from {{ ref('stg_prix') }}
order by produit_id, semaine_debut desc, produit, categorie
