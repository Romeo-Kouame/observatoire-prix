-- Un bulletin reçu par ligne : sert à la page de santé de l'API.
-- statut : ok (chargé), erreur (écarté à l'ingestion), mis_de_cote (un prix mal lu a été
-- repéré à la vérification : toute la semaine est retirée en attendant la correction).
-- Les messages d'erreur, techniques, restent dans brut.
with mises_de_cote as (
    select distinct semaine_debut from {{ ref('int_verifications') }}
    where a_jour and verdict = 'lecture_fausse'
)
select
    b.sha256, b.semaine_debut, b.semaine_fin, b.nom_fichier,
    case when b.statut = 'ok' and m.semaine_debut is not null then 'mis_de_cote'
         else b.statut end as statut,
    b.recu_le, b.url
from {{ source('brut', 'bulletins') }} b
left join mises_de_cote m using (semaine_debut)
