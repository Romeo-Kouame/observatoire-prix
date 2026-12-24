"""Réglages de production : sans clé secrète, l'API ne doit pas démarrer sur Vercel."""
import os
import subprocess
import sys
from pathlib import Path

API = Path(__file__).resolve().parents[2]


def charger_reglages(**env):
    """Importe config.settings dans un processus à part, avec un environnement maîtrisé."""
    propre = {k: v for k, v in os.environ.items() if k not in ("DJANGO_SECRET_KEY", "VERCEL")}
    return subprocess.run(
        [sys.executable, "-c", "import config.settings"],
        cwd=API, env={**propre, **env}, capture_output=True, text=True, check=False,
    )


def test_production_sans_cle_refuse_de_demarrer():
    r = charger_reglages(VERCEL="1")
    assert r.returncode != 0
    assert "DJANGO_SECRET_KEY manque" in r.stderr


def test_production_avec_cle_demarre():
    assert charger_reglages(VERCEL="1", DJANGO_SECRET_KEY="une-cle-de-test").returncode == 0


def test_local_sans_cle_garde_la_valeur_de_secours():
    assert charger_reglages().returncode == 0
