{{ config(indexes=[{'columns': ['semaine_debut', 'produit_id']}], post_hook='analyze {{ this }}') }}
-- Grain : une semaine x un produit x une région. Prix en FCFA/kg.
-- Une semaine dont un prix est mal lu (verdict lecture_fausse) est mise de côté en entier,
-- comme un bulletin en erreur à l'ingestion : rien de faux n'est publié.
with verdicts as (
    select semaine_debut, produit_id, region_id, verdict
    from {{ ref('int_verifications') }}
    where a_jour
), gardes as (
    select i.*, v.verdict as verification
    from {{ ref('int_prix') }} i
    left join verdicts v using (semaine_debut, produit_id, region_id)
    where i.semaine_debut not in (
        select semaine_debut from verdicts where verdict = 'lecture_fausse')
), medianes as (
    select semaine_debut, produit_id, type_suivi, count(*) as nb_regions,
        percentile_cont(0.5) within group (order by prix_suivi) as mediane
    from gardes where prix_suivi is not null
    group by 1, 2, 3
)
select g.*,
    case g.verification
        -- Vérifié dans le PDF et crédible : il compte comme les autres, alertes comprises.
        when 'conforme' then false
        -- Vérifié dans le PDF, mais sans doute une faute de l'OCPV.
        when 'aberrant' then true
        else coalesce(m.nb_regions >= 5
            and (g.prix_suivi > m.mediane * {{ var('facteur_suspect') }}
                 or g.prix_suivi * {{ var('facteur_suspect') }} < m.mediane), false)
        -- Moyen publié avec une case min ou max vide dans le PDF : l'OCPV l'a calculé avec
        -- une valeur non imprimée (ou zéro), il est douteux. Vu dans 8 vrais bulletins.
        or (g.prix_moyen is not null and (g.prix_min is null or g.prix_max is null))
    end as suspect
from gardes g
left join medianes m using (semaine_debut, produit_id, type_suivi)
