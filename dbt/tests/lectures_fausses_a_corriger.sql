-- Un prix a été mal lu par l'extraction : sa semaine est retirée de fct_prix. À corriger
-- dans ingestion/ avec un test (règle 5), puis `python -m ingestion rejouer`.
{{ config(severity='warn', store_failures=true) }}
select semaine_debut, produit, region, prix_vu, note
from {{ ref('int_verifications') }}
where a_jour and verdict = 'lecture_fausse'
