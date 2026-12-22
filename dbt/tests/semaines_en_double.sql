-- Deux PDF différents pour la même semaine : correction de l'OCPV, ou date erronée ?
{{ config(severity='warn', store_failures=true) }}
select semaine_debut, count(*) as nb, array_agg(nom_fichier) as fichiers
from {{ source('brut', 'bulletins') }} where statut = 'ok'
group by 1 having count(*) > 1
