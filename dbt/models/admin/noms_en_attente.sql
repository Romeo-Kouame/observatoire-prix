-- Pour l'admin local seulement : noms imprimés absents des tables de correspondance, ou
-- rattachés provisoirement (note « A VALIDER »), avec leur contexte pour décider.
with seeds as (
    select 'produit' as genre, nom_bulletin, nom_retenu, note from {{ ref('noms_produits') }}
    union all
    select 'region', nom_bulletin, nom_retenu, note from {{ ref('noms_regions') }}
), vus as (
    select 'produit' as genre, produit_brut as nom_bulletin, semaine_debut, ville, sha256, page
    from {{ ref('stg_prix') }}
    union all
    select 'region', region_brut, semaine_debut, ville, sha256, page from {{ ref('stg_prix') }}
), contexte as (
    select genre, {{ cle('nom_bulletin') }} as cle_nom, min(nom_bulletin) as nom_bulletin,
        count(distinct semaine_debut) as nb_semaines,
        min(semaine_debut) as premiere_semaine, max(semaine_debut) as derniere_semaine,
        string_agg(distinct ville, ', ' order by ville) as villes,
        -- Un exemple, dans le bulletin le plus récent, pour afficher la page du PDF.
        (array_agg(sha256 order by semaine_debut desc, page))[1] as sha256,
        (array_agg(page order by semaine_debut desc, page))[1] as page
    from vus group by 1, 2
)
select
    c.genre || '|' || c.cle_nom as cle,
    c.genre, c.nom_bulletin, s.nom_retenu, s.note,
    case when s.nom_bulletin is null then 'inconnu' else 'a_valider' end as statut,
    c.nb_semaines, c.premiere_semaine, c.derniere_semaine, c.villes, c.sha256, c.page
from contexte c
left join seeds s on s.genre = c.genre and {{ cle('s.nom_bulletin') }} = c.cle_nom
where s.nom_bulletin is null or s.note ilike 'A VALIDER%'
