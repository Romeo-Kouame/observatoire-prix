-- Bloquant : le calendrier et la variation sur 4 semaines en dépendent.
select semaine_debut from {{ ref('stg_bulletins') }} where extract(isodow from semaine_debut) <> 1
