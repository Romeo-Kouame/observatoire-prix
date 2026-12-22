-- Bloquant : chaque prix brut retenu doit se retrouver dans la table de faits.
-- Échoue par exemple si deux produits d'un même bulletin sont fusionnés par erreur.
select brut, faits
from (select count(*) as brut from {{ ref('stg_prix') }}) b
cross join (select count(prix_min) + count(prix_max) + count(prix_moyen)
                 + count(prix_gros) + count(prix_detail) as faits from {{ ref('fct_prix') }}) f
where brut <> faits
