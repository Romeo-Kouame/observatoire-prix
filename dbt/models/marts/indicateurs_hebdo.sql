-- Évolution sur 4 semaines et comparaison aux autres régions.
-- Si le bulletin d'il y a 4 semaines manque, la variation reste vide : on n'invente rien.
with calcul as (
    select
        f.semaine_debut, f.produit_id, f.region_id, f.type_suivi, f.prix_suivi, f.suspect,
        f.verification,
        a.prix_suivi as prix_4_semaines_avant,
        a.suspect    as avant_suspect,
        autres.mediane as mediane_autres_regions
    from {{ ref('fct_prix') }} f
    left join {{ ref('fct_prix') }} a
        on  a.semaine_debut = f.semaine_debut - 28
        and a.produit_id = f.produit_id
        and a.region_id  = f.region_id
        and a.type_suivi = f.type_suivi
    left join lateral (
        select percentile_cont(0.5) within group (order by o.prix_suivi) as mediane
        from {{ ref('fct_prix') }} o
        where o.semaine_debut = f.semaine_debut
          and o.produit_id = f.produit_id
          and o.type_suivi = f.type_suivi
          and o.region_id <> f.region_id
    ) autres on true
    where f.prix_suivi is not null
)
select
    semaine_debut, produit_id, region_id, type_suivi, prix_suivi, suspect, verification,
    prix_4_semaines_avant,
    round(100.0 * (prix_suivi - prix_4_semaines_avant) / prix_4_semaines_avant, 1)
        as variation_4_semaines_pct,
    mediane_autres_regions,
    round((100 * (prix_suivi - mediane_autres_regions) / mediane_autres_regions)::numeric, 1)
        as ecart_autres_regions_pct,
    coalesce(not suspect and not avant_suspect
        and 100.0 * (prix_suivi - prix_4_semaines_avant) / prix_4_semaines_avant
            >= {{ var('seuil_alerte_pct') }}, false) as alerte,
    -- Variation fiable : les deux prix existent et aucun n'est suspect.
    coalesce(not suspect and not avant_suspect and prix_4_semaines_avant is not null, false)
        as comparable
from calcul
