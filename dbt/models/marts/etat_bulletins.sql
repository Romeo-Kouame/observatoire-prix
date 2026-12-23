-- Un bulletin reçu par ligne, chargé ou écarté : sert à la page de santé de l'API.
-- Les messages d'erreur, techniques, restent dans brut.
select sha256, semaine_debut, semaine_fin, nom_fichier, statut, recu_le, url
from {{ source('brut', 'bulletins') }}
