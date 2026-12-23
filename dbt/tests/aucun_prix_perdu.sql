-- Bloquant : chaque prix brut retenu doit se retrouver après le pivot (une ligne par
-- semaine, produit et région). Échoue par exemple si deux produits d'un même bulletin sont
-- fusionnés par erreur. Les semaines mises de côté à la vérification sortent après.
select brut, pivot
from (select count(*) as brut from {{ ref('stg_prix') }}) b
cross join (select count(prix_min) + count(prix_max) + count(prix_moyen)
                 + count(prix_gros) + count(prix_detail) as pivot from {{ ref('int_prix') }}) p
where brut <> pivot
