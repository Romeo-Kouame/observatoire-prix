-- Un seul bulletin par semaine : si l'OCPV republie, la version reçue en dernier l'emporte.
select sha256, nom_fichier, url, semaine_debut, semaine_fin, recu_le
from (
    select *, row_number() over (
        partition by semaine_debut order by recu_le desc, sha256) as rang
    from {{ source('brut', 'bulletins') }}
    where statut = 'ok'
) b
where rang = 1
