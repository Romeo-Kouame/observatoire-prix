-- Grain : une semaine x un produit. Vue nationale, pour l'accueil et les courbes du site.
-- prix_median : médiane des régions relevées cette semaine-là (prix suspects exclus).
-- variation_4_semaines_pct : médiane des variations calculées région par région, sur les
-- seules régions présentes aux deux dates. Comparer deux médianes mélangerait deux groupes
-- de régions : une région chère qui sort du bulletin ferait « baisser » le produit.
with niveaux as (
    select semaine_debut, produit_id, type_suivi,
        count(*)                                                as nb_regions,
        percentile_cont(0.5) within group (order by prix_suivi) as prix_median,
        min(prix_suivi)                                         as prix_min_regions,
        max(prix_suivi)                                         as prix_max_regions
    from {{ ref('fct_prix') }}
    where not suspect and prix_suivi is not null
    group by 1, 2, 3
), variations as (
    select semaine_debut, produit_id, type_suivi,
        count(*) as nb_regions_comparables,
        percentile_cont(0.5) within group (order by variation_4_semaines_pct) as variation,
        count(*) filter (where alerte) as nb_alertes_regionales
    from {{ ref('indicateurs_hebdo') }}
    where comparable
    group by 1, 2, 3
)
select
    n.semaine_debut, n.produit_id, n.type_suivi, n.nb_regions,
    round(n.prix_median::numeric) as prix_median, n.prix_min_regions, n.prix_max_regions,
    coalesce(v.nb_regions_comparables, 0) as nb_regions_comparables,
    -- Trop peu de régions comparables : pas de tendance plutôt qu'une tendance fragile.
    case when v.nb_regions_comparables >= {{ var('min_regions_tendance') }}
         then round(v.variation::numeric, 1) end as variation_4_semaines_pct,
    coalesce(v.nb_alertes_regionales, 0) as nb_alertes_regionales,
    coalesce(v.nb_regions_comparables >= {{ var('min_regions_tendance') }}
        and v.variation >= {{ var('seuil_alerte_national_pct') }}, false) as alerte
from niveaux n
left join variations v using (semaine_debut, produit_id, type_suivi)
