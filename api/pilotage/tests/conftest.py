import shutil

import pytest
from django.test.utils import setup_databases, teardown_databases


@pytest.fixture(scope="session")
def django_db_setup(django_db_blocker):
    """Base de test SQLite pour les comptes et les lancements. Les prix restent lus dans la
    base construite par dbt (alias donnees), sans copie : ces tests passent après dbt build."""
    with django_db_blocker.unblock():
        anciennes = setup_databases(verbosity=0, interactive=False, aliases={"default"})
    yield
    with django_db_blocker.unblock():
        teardown_databases(anciennes, verbosity=0)


@pytest.fixture
def seeds(tmp_path, settings):
    """Copie des seeds : un test n'écrit jamais dans dbt/seeds."""
    for fichier in settings.SEEDS.glob("*.csv"):
        shutil.copy(fichier, tmp_path)
    settings.SEEDS = tmp_path
    return tmp_path


@pytest.fixture(autouse=True)
def journaux(tmp_path, settings):
    settings.JOURNAUX = tmp_path / "journaux"


@pytest.fixture
def sql():
    from django.db import connections

    def executer(requete, *params):
        with connections["donnees"].cursor() as cur:
            cur.execute(requete, params)
            return cur.fetchall()
    return executer
