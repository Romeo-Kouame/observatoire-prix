-- Verdict qui ne retrouve plus son prix (valeur changée par un rejeu, slug renommé) :
-- il n'a plus d'effet. Revoir le prix dans l'admin, ou retirer la ligne du seed.
{{ config(severity='warn', store_failures=true) }}
select semaine_debut, produit, region, prix_vu, prix_actuel, verdict
from {{ ref('int_verifications') }}
where not a_jour
