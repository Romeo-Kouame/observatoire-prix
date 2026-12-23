-- Grain : une semaine x un produit x une région, pour tous les bulletins chargés.
-- Avant le changement de format, l'OCPV publiait gros/détail ; ensuite min/max/moyen.
-- prix_suivi est la série à tracer ; type_suivi dit laquelle, on ne compare jamais les deux.
with pivot as (
    select
        semaine_debut, produit_id, region_id,
        max(ville)                                  as ville,
        max(prix) filter (where type_prix = 'min')    as prix_min,
        max(prix) filter (where type_prix = 'max')    as prix_max,
        max(prix) filter (where type_prix = 'moyen')  as prix_moyen,
        max(prix) filter (where type_prix = 'gros')   as prix_gros,
        max(prix) filter (where type_prix = 'detail') as prix_detail
    from {{ ref('stg_prix') }}
    group by 1, 2, 3
)
select *,
    coalesce(prix_moyen, prix_detail) as prix_suivi,
    case when prix_moyen is not null then 'moyen'
         when prix_detail is not null then 'detail' end as type_suivi
from pivot
