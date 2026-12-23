{{ config(indexes=[{'columns': ['semaine_debut', 'produit_id']}], post_hook='analyze {{ this }}') }}
-- Grain : une semaine x un produit x une région. Prix en FCFA/kg.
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
), suivi as (
    select *,
        coalesce(prix_moyen, prix_detail) as prix_suivi,
        case when prix_moyen is not null then 'moyen'
             when prix_detail is not null then 'detail' end as type_suivi
    from pivot
), medianes as (
    select semaine_debut, produit_id, type_suivi, count(*) as nb_regions,
        percentile_cont(0.5) within group (order by prix_suivi) as mediane
    from suivi where prix_suivi is not null
    group by 1, 2, 3
)
select s.*,
    coalesce(m.nb_regions >= 5
        and (s.prix_suivi > m.mediane * {{ var('facteur_suspect') }}
             or s.prix_suivi * {{ var('facteur_suspect') }} < m.mediane), false)
    -- Moyen publié avec une case min ou max vide dans le PDF : l'OCPV l'a calculé avec une
    -- valeur non imprimée (ou zéro), il est douteux. Vu dans 8 vrais bulletins.
    or (s.prix_moyen is not null and (s.prix_min is null or s.prix_max is null)) as suspect
from suivi s
left join medianes m using (semaine_debut, produit_id, type_suivi)
