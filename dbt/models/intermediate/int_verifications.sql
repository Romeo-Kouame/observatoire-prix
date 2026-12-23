-- Verdicts rendus à la main dans l'admin (seed verifications_prix), rattachés à leur prix.
-- Un verdict ne vaut que pour la valeur vue : si un rejeu change le prix, ou si un
-- renommage change le slug, il est périmé (a_jour = false) et n'a plus d'effet.
select
    v.semaine_debut, v.produit, v.region, v.prix_vu, v.verdict, v.note, v.verifie_le,
    p.produit_id, r.region_id,
    i.prix_suivi as prix_actuel,
    coalesce(i.prix_suivi = v.prix_vu, false) as a_jour
from {{ ref('verifications_prix') }} v
left join {{ ref('dim_produit') }} p on p.slug = v.produit
left join {{ ref('dim_region') }} r on r.slug = v.region
left join {{ ref('int_prix') }} i
    on  i.semaine_debut = v.semaine_debut
    and i.produit_id = p.produit_id
    and i.region_id = r.region_id
