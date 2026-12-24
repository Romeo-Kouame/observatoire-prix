"""Chargement dans PostgreSQL. Connexion par les variables standard PGHOST, PGPORT..."""
import hashlib
import os
import re
from pathlib import Path

import psycopg

from .extraire import CHAMPS, extraire

LOCAL = {"PGHOST": "localhost", "PGPORT": "5433", "PGUSER": "obs",
         "PGPASSWORD": "obs", "PGDATABASE": "obs"}  # = docker-compose.yml


def connexion():
    for cle, valeur in LOCAL.items():
        os.environ.setdefault(cle, valeur)
    conn = psycopg.connect(autocommit=True)
    conn.execute(Path(__file__).with_name("schema.sql").read_text(encoding="utf-8"))
    return conn


def urls_connues(conn):
    return {u for (u,) in conn.execute("select url from brut.bulletins where url is not null")}


def date_du_nom(nom):
    """PRIX_A_LA_CONSOMMATION_07_12_AU_13_12_2026.pdf -> '13/12/2026'"""
    m = re.search(r"AU_(\d\d)_(\d\d)_(\d{4})", nom.upper())
    return "/".join(m.groups()) if m else None


def charger(conn, contenu, nom, url=None):
    """Extrait puis enregistre un PDF. Rejouable : remplace les prix de ce fichier.

    Un bulletin en erreur est conservé avec ses messages, mais aucun de ses prix
    n'est chargé. Rend (statut, nombre de prix, messages).
    """
    debut = fin = None
    lignes = []
    try:
        debut, fin, lignes, erreurs, avert = extraire(contenu)
    except Exception as e:  # noqa: BLE001 - un PDF illisible ne doit pas arrêter les autres
        erreurs, avert = [f"{type(e).__name__}: {e}"], []
    if fin and date_du_nom(nom) not in (None, f"{fin:%d/%m/%Y}"):
        avert.append(f"le nom du fichier annonce le {date_du_nom(nom)}, le PDF le {fin:%d/%m/%Y}")
    statut = "erreur" if erreurs else "ok"
    messages = [f"[erreur] {m}" for m in erreurs] + [f"[à vérifier] {m}" for m in avert]
    sha = hashlib.sha256(contenu).hexdigest()

    with conn.transaction():
        conn.execute(
            """insert into brut.bulletins (sha256, nom_fichier, url, contenu, semaine_debut,
                                           semaine_fin, statut, messages)
               values (%s, %s, %s, %s, %s, %s, %s, %s)
               on conflict (sha256) do update set
                   url = coalesce(excluded.url, brut.bulletins.url),
                   semaine_debut = excluded.semaine_debut, semaine_fin = excluded.semaine_fin,
                   statut = excluded.statut, messages = excluded.messages, traite_le = now()""",
            (sha, nom, url, contenu, debut, fin, statut, messages))
        conn.execute("delete from brut.prix where sha256 = %s", (sha,))
        if statut == "ok":
            with conn.cursor().copy(
                    f"copy brut.prix (sha256, {', '.join(CHAMPS)}) from stdin") as copie:
                for l in lignes:
                    copie.write_row((sha, *(l[c] for c in CHAMPS)))
    return statut, len(lignes) if statut == "ok" else 0, messages
