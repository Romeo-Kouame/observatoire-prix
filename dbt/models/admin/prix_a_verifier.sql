-- Pour l'admin local seulement : prix suspects ou déjà jugés, avec de quoi retrouver la
-- case dans le PDF. cle sert de clé primaire à Django, qui refuse les clés composées.
-- Part de int_prix pour garder visibles les semaines mises de côté (lecture_fausse).
with origine as (
    select semaine_debut, produit_id, region_id,
        max(sha256) as sha256, max(page) as page,
        max(produit_brut) as produit_brut, max(region_brut) as region_brut
    from {{ ref('stg_prix') }}
    group by 1, 2, 3
), verdicts as (
    select * from {{ ref('int_verifications') }} where a_jour
)
select
    i.semaine_debut || '|' || p.slug || '|' || r.slug as cle,
    i.semaine_debut, p.slug as produit, p.produit as produit_nom,
    r.slug as region, r.region as region_nom, i.ville, i.type_suivi, i.prix_suivi,
    i.prix_min, i.prix_max, i.prix_moyen, i.prix_gros, i.prix_detail,
    ind.mediane_autres_regions, ind.ecart_autres_regions_pct,
    coalesce(f.suspect, true) as suspect,
    v.verdict as verification,
    o.sha256, o.page, o.produit_brut, o.region_brut
from {{ ref('int_prix') }} i
join {{ ref('dim_produit') }} p using (produit_id)
join {{ ref('dim_region') }} r using (region_id)
join origine o using (semaine_debut, produit_id, region_id)
left join {{ ref('fct_prix') }} f using (semaine_debut, produit_id, region_id)
left join {{ ref('indicateurs_hebdo') }} ind using (semaine_debut, produit_id, region_id)
left join verdicts v using (semaine_debut, produit_id, region_id)
where f.suspect or v.verdict is not null
