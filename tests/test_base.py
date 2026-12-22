"""Demande un PostgreSQL. Travaille dans une base temporaire, jamais dans la vraie."""
import os
import uuid

import psycopg
import pytest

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
