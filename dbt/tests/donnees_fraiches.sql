-- Prévient si aucun bulletin récent n'est arrivé (site modifié, publication en pause...)
-- ou si aucun bulletin n'est valide : max() vaut alors NULL, et sans le "is null" le test
-- resterait vert alors que la base est vide.
{{ config(severity='warn') }}
select max(semaine_fin) as dernier from {{ ref('stg_bulletins') }}
having max(semaine_fin) is null or max(semaine_fin) < current_date - 21
