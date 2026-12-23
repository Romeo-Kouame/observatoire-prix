-- Une ligne par prix publié, avec des noms harmonisés grâce aux tables de correspondance.
-- Les catégories sont imprimées en capitales sans accents (« FECULENTS ») : on les réécrit.
select
    b.semaine_debut,
    md5({{ cle('coalesce(np.nom_retenu, p.produit)') }}) as produit_id,
    coalesce(np.nom_retenu, p.produit)                   as produit,
    np.nom_retenu is not null                            as produit_connu,
    md5({{ cle('coalesce(nr.nom_retenu, p.region)') }})  as region_id,
    coalesce(nr.nom_retenu, p.region)                    as region,
    nr.nom_retenu is not null                            as region_connue,
    p.section,
    coalesce(nc.nom_retenu, initcap(p.categorie))        as categorie,
    nc.nom_retenu is not null                            as categorie_connue,
    p.ville,
    p.type_prix,
    p.prix,
    p.sha256,
    -- Pour retrouver la case dans le PDF (admin local) : page et noms tels qu'imprimés.
    p.page,
    p.produit as produit_brut,
    p.region  as region_brut
from {{ source('brut', 'prix') }} p
join {{ ref('stg_bulletins') }} b using (sha256)
left join {{ ref('noms_produits') }} np on {{ cle('np.nom_bulletin') }} = {{ cle('p.produit') }}
left join {{ ref('noms_regions') }}  nr on {{ cle('nr.nom_bulletin') }} = {{ cle('p.region') }}
left join {{ ref('noms_categories') }} nc on {{ cle('nc.nom_bulletin') }} = {{ cle('p.categorie') }}
