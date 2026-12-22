-- Zone brute : on y garde ce que la source a publié, sans rien corriger.
create schema if not exists brut;

create table if not exists brut.bulletins (
    sha256         text primary key,          -- empreinte du PDF : un même fichier n'entre qu'une fois
    nom_fichier    text not null,
    url            text,                      -- null si importé à la main
    contenu        bytea not null,            -- PDF d'origine, pour pouvoir tout rejouer
    recu_le        timestamptz not null default now(),
    semaine_debut  date,
    semaine_fin    date,
    statut         text not null check (statut in ('ok', 'erreur')),
    messages       text[] not null default '{}',
    traite_le      timestamptz not null default now()
);
create index if not exists bulletins_url on brut.bulletins (url);

create table if not exists brut.prix (
    sha256     text not null references brut.bulletins on delete cascade,
    page       int  not null,
    section    text not null,
    categorie  text not null,
    produit    text not null,
    region     text not null,
    ville      text not null,
    type_prix  text not null check (type_prix in ('min', 'max', 'moyen', 'gros', 'detail')),
    prix       int  not null,                 -- FCFA par kg
    primary key (sha256, produit, region, type_prix)
);
