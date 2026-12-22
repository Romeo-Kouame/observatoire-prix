-- Prévient si aucun bulletin récent n'est arrivé (site modifié, publication en pause...)
{{ config(severity='warn') }}
select max(semaine_fin) as dernier from {{ ref('stg_bulletins') }}
having max(semaine_fin) < current_date - 21
