"""Réglages de l'API. Tout ce qui change entre le poste local et la production vient de
variables d'environnement : aucun secret dans le code (règle 7)."""
import os

DEBUG = os.environ.get("DJANGO_DEBUG") == "1"
# La clé ne protège ici ni session ni formulaire (API en lecture, sans compte) ; en
# production elle vient quand même de l'environnement.
SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "dev-seulement-pas-un-secret")
ALLOWED_HOSTS = os.environ.get("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1").split(",")
# Sites autorisés à appeler l'API depuis le navigateur (CORS).
API_ORIGINES = os.environ.get("API_ORIGINES", "http://localhost:3000").split(",")

INSTALLED_APPS = ["rest_framework", "drf_spectacular", "prix"]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "prix.middleware.CorsLecture",  # tôt : les erreurs aussi doivent être lisibles par le site
    "django.middleware.common.CommonMiddleware",
    "django.middleware.http.ConditionalGetMiddleware",
    "prix.middleware.CacheControle",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"

# L'API se connecte avec le rôle api_lecture, qui ne peut que lire le schéma analytique :
# même une faille dans le code ne pourrait rien écrire ni lire dans brut.
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "HOST": os.environ.get("PGHOST", "localhost"),
        "PORT": os.environ.get("PGPORT", "5433"),
        "NAME": os.environ.get("PGDATABASE", "obs"),
        "USER": os.environ.get("API_PGUSER", "api_lecture"),
        "PASSWORD": os.environ.get("API_PGPASSWORD", "api_lecture"),
        "OPTIONS": {"sslmode": os.environ.get("PGSSLMODE", "prefer")},
        "CONN_MAX_AGE": 60,
    }
}

# Cache en mémoire du processus : il sert au compteur de requêtes par visiteur.
CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}

REST_FRAMEWORK = {
    # Pas de comptes : tout est public et en lecture.
    "DEFAULT_AUTHENTICATION_CLASSES": [],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.AllowAny"],
    "UNAUTHENTICATED_USER": None,
    # JSON seulement : pas de pages HTML « navigables », moins de surface et de code.
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_PARSER_CLASSES": [],
    "DEFAULT_THROTTLE_CLASSES": ["rest_framework.throttling.AnonRateThrottle"],
    "DEFAULT_THROTTLE_RATES": {"anon": os.environ.get("API_LIMITE", "60/min")},
    "DEFAULT_PAGINATION_CLASS": "prix.pagination.Pagination",
    "PAGE_SIZE": 500,
    # Les pourcentages sortent en nombres JSON, pas en chaînes.
    "COERCE_DECIMAL_TO_STRING": False,
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
}

SPECTACULAR_SETTINGS = {
    "TITLE": "Observatoire des prix alimentaires en Côte d'Ivoire",
    "DESCRIPTION": (
        "Prix hebdomadaires relevés par l'OCPV (Office d'aide à la commercialisation des "
        "produits vivriers), tirés des bulletins publiés sur economie-ivoirienne.ci. "
        "Les variations et les alertes sont nos calculs, pas des chiffres officiels."
    ),
    "VERSION": "1",
    "SERVE_INCLUDE_SCHEMA": False,
}

TEMPLATES = [{"BACKEND": "django.template.backends.django.DjangoTemplates", "APP_DIRS": True}]

LANGUAGE_CODE = "fr"
TIME_ZONE = "Africa/Abidjan"
USE_TZ = True
STATIC_URL = "static/"

# Chaque erreur 500 est écrite dans la sortie de l'hébergeur, jamais montrée au visiteur.
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "loggers": {"django.request": {"handlers": ["console"], "level": "ERROR"}},
}

if not DEBUG:
    SECURE_CONTENT_TYPE_NOSNIFF = True
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
