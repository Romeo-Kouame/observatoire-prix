"""Demande un PostgreSQL. Travaille dans une base temporaire, jamais dans la vraie."""
import os
import sys
import uuid

import psycopg
import pytest

from ingestion import __main__ as commande
from ingestion import base
from tests.repliques import CAS, creer


@pytest.fixture
def conn(monkeypatch):
    for cle, valeur in base.LOCAL.items():
        monkeypatch.setenv(cle, os.environ.get(cle, valeur))
    try:
        admin = psycopg.connect(autocommit=True, connect_timeout=3)
    except psycopg.OperationalError:
        if os.environ.get("CI"):
            raise
        pytest.skip("PostgreSQL non démarré (docker compose up -d)")
    nom = f"test_{uuid.uuid4().hex[:8]}"
    admin.execute(f"create database {nom}")
    monkeypatch.setenv("PGDATABASE", nom)
    c = base.connexion()
    yield c
    c.close()
    admin.execute(f"drop database {nom}")
    admin.close()


def compter(conn):
    return conn.execute("select (select count(*) from brut.bulletins), "
                        "(select count(*) from brut.prix)").fetchone()


def test_relancer_ne_cree_aucun_doublon(conn, tmp_path):
    f = tmp_path / "b.pdf"
    attendu = creer(f, *CAS["janv2024_gros_detail"])
    for _ in range(2):
        assert base.charger(conn, f.read_bytes(), "b.pdf", "http://x/b.pdf")[:2] == ("ok", len(attendu))
        assert compter(conn) == (1, len(attendu))
    assert base.urls_connues(conn) == {"http://x/b.pdf"}


def test_pdf_illisible_mis_de_cote(conn):
    statut, n, messages = base.charger(conn, b"%PDF-1.7 casse", "x.pdf")
    assert (statut, n) == ("erreur", 0) and messages
    assert compter(conn) == (1, 0)


def test_date_du_nom_differente_signalee(conn, tmp_path):
    f = tmp_path / "b.pdf"
    creer(f, *CAS["dec2026"])
    messages = base.charger(conn, f.read_bytes(), "PRIX_03_08_AU_09_07_2026.pdf")[2]
    assert any("09/07/2026" in m and "13/12/2026" in m for m in messages)


def test_rejouer_seulement_les_bulletins_en_erreur(conn, tmp_path, monkeypatch):
    """Cas du 24/12/2026 : une correction du code récupère 2 bulletins écartés. En production,
    on ne relit qu'eux : n'ayant aucun prix en base, rien n'est effacé, et les autres bulletins
    ne sont pas touchés."""
    attendu = {}
    for nom, cas in (("garde.pdf", "janv2024_gros_detail"), ("ecarte.pdf", "dec2026")):
        f = tmp_path / nom
        attendu[nom] = len(creer(f, *CAS[cas]))
        base.charger(conn, f.read_bytes(), nom)
    # Écarté par une version précédente du code : statut erreur, aucun prix.
    conn.execute("delete from brut.prix where sha256 = "
                 "(select sha256 from brut.bulletins where nom_fichier = 'ecarte.pdf')")
    conn.execute("update brut.bulletins set statut = 'erreur', messages = %s "
                 "where nom_fichier = 'ecarte.pdf'", (["[erreur] p6 : 33 nombres imprimés, 31 extraits"],))
    etat = ("select b.nom_fichier, b.statut, b.traite_le, count(p.sha256) from brut.bulletins b "
            "left join brut.prix p using (sha256) group by b.sha256")
    avant = {nom: reste for nom, *reste in conn.execute(etat)}

    monkeypatch.setattr(commande, "connexion", lambda: conn)
    monkeypatch.setattr(sys, "argv", ["python -m ingestion", "rejouer", "--erreurs"])
    assert commande.main() == 0

    apres = {nom: reste for nom, *reste in conn.execute(etat)}
    assert apres["garde.pdf"] == avant["garde.pdf"]  # ni relu ni réécrit
    statut, traite_le, n = apres["ecarte.pdf"]
    assert (statut, n) == ("ok", attendu["ecarte.pdf"]) and traite_le > avant["ecarte.pdf"][1]
