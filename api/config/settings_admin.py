"""Réglages de l'admin local : vérification des prix et des noms, lancement du pipeline.

Jamais déployé : l'API publique tourne avec config.settings, qui ne contient ni l'admin ni
ses applications. Lancement : python api/manage.py runserver --settings=config.settings_admin
"""
import os
import secrets
import sys
from pathlib import Path

from .settings import *  # noqa: F403
from .settings import DATABASES

API = Path(__file__).resolve().parent.parent
RACINE = API.parent
# Le module ingestion sert à retrouver une case dans un PDF.
sys.path.insert(0, str(RACINE))

DEBUG = True  # local seulement : sert aussi les fichiers CSS et JS de l'admin
ALLOWED_HOSTS = ["localhost", "127.0.0.1"]

# Clé de session tirée au hasard au premier lancement, gardée hors de Git.
_cle = API / ".cle_admin"
if not _cle.exists():
    _cle.write_text(secrets.token_urlsafe(50), encoding="utf-8")
SECRET_KEY = _cle.read_text(encoding="utf-8").strip()

# pilotage d'abord : son admin/index.html (le tableau de bord) remplace celui d'Unfold.
INSTALLED_APPS = [
    "pilotage",
    "unfold",
    "unfold.contrib.filters",
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "prix",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls_admin"

# Deux bases : les comptes, les sessions et l'historique des lancements dans un fichier
# SQLite local ; les prix dans PostgreSQL, avec le rôle propriétaire (il faut lire les PDF
# de brut). L'admin n'écrit jamais dans PostgreSQL : ses verdicts vont dans les CSV.
DATABASES = {
    "default": {"ENGINE": "django.db.backends.sqlite3", "NAME": API / "admin_local.sqlite3"},
    "donnees": {
        **DATABASES["default"],
        "USER": os.environ.get("PGUSER", "obs"),
        "PASSWORD": os.environ.get("PGPASSWORD", "obs"),
    },
}
DATABASE_ROUTERS = ["config.routeur.Routeur"]

SESSION_COOKIE_AGE = 8 * 3600  # une journée de travail
SESSION_EXPIRE_AT_BROWSER_CLOSE = True

TEMPLATES = [{
    "BACKEND": "django.template.backends.django.DjangoTemplates",
    "APP_DIRS": True,
    "OPTIONS": {"context_processors": [
        "django.template.context_processors.request",
        "django.contrib.auth.context_processors.auth",
        "django.contrib.messages.context_processors.messages",
    ]},
}]

# Fichiers que l'admin modifie : les seeds dbt, relus puis commités à la main.
SEEDS = RACINE / "dbt" / "seeds"
JOURNAUX = API / "journaux"

UNFOLD = {
    "SITE_TITLE": "Observatoire des prix",
    "SITE_HEADER": "Observatoire des prix",
    "SITE_SUBHEADER": "Pilotage local",
    "SITE_SYMBOL": "monitoring",
    "SITE_URL": None,
    "SHOW_VIEW_ON_SITE": False,
    "DASHBOARD_CALLBACK": "pilotage.tableau.contexte",
    "STYLES": [lambda request: "/static/pilotage/pilotage.css"],
    "ENVIRONMENT": "pilotage.tableau.environnement",
    "SIDEBAR": {
        "show_search": False,
        "show_all_applications": False,
        "navigation": [
            {"title": "Pilotage", "items": [
                {"title": "Tableau de bord", "icon": "dashboard",
                 "link": "/admin/"},
                {"title": "Lancements", "icon": "play_circle",
                 "link": "/admin/pilotage/lancement/"},
            ]},
            {"title": "Vérifications", "items": [
                {"title": "Prix suspects", "icon": "price_check",
                 "link": "/admin/pilotage/prixaverifier/"},
                {"title": "Noms en attente", "icon": "spellcheck",
                 "link": "/admin/pilotage/nomenattente/"},
            ]},
            {"title": "Comptes", "items": [
                {"title": "Utilisateurs", "icon": "person",
                 "link": "/admin/auth/user/"},
            ]},
        ],
    },
}
