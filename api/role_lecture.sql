-- Rôle de l'API : lecture seule. À créer une fois par base, avant le premier dbt build.
-- Les droits sur les tables sont donnés par dbt (dbt_project.yml), à chaque construction.
-- Mot de passe local uniquement (comme "obs" dans docker-compose.yml) : en production,
-- créer le rôle avec un vrai mot de passe, gardé hors de Git.
create role api_lecture login password 'api_lecture';
