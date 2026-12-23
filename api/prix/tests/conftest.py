import pytest
from django.core.cache import cache


@pytest.fixture(scope="session")
def django_db_setup():
    """Pas de base de test : les tables viennent de dbt, on lit la base telle quelle,
    avec le rôle api_lecture. Ces tests se lancent donc après `dbt build`."""


@pytest.fixture(autouse=True)
def vider_cache():
    # Le compteur de requêtes par visiteur vit dans le cache : chaque test repart de zéro.
    cache.clear()


@pytest.fixture
def sql():
    from django.db import connection

    def executer(requete, *params):
        with connection.cursor() as cur:
            cur.execute(requete, params)
            return cur.fetchall()
    return executer
