-- Calendrier complet : les semaines sans bulletin restent visibles
select
    s::date                              as semaine_debut,
    s::date + 6                          as semaine_fin,
    extract(isoyear from s)::int         as annee,
    extract(week from s)::int            as numero_semaine,
    b.semaine_debut is not null          as bulletin_disponible,
    b.url
from generate_series(
    (select min(semaine_debut) from {{ ref('stg_bulletins') }})::timestamp,
    (select max(semaine_debut) from {{ ref('stg_bulletins') }})::timestamp,
    interval '7 days') s
left join {{ ref('stg_bulletins') }} b on b.semaine_debut = s::date
