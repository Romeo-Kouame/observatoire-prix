from django.conf import settings
from django.utils.cache import patch_cache_control, patch_vary_headers

# Les données changent une fois par semaine : une heure de cache côté navigateur et CDN
# évite de solliciter la base pour rien.
DUREE = 3600


class CacheControle:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        reponse = self.get_response(request)
        if (request.method in ("GET", "HEAD") and reponse.status_code == 200
                and not reponse.has_header("Cache-Control")):
            patch_cache_control(reponse, public=True, max_age=DUREE)
        return reponse


class CorsLecture:
    """CORS minimal. L'API ne sert que des GET publics, sans cookie ni en-tête particulier :
    le navigateur n'envoie pas de requête préalable (preflight), il suffit d'autoriser
    l'origine du site. Vary: Origin empêche un cache de servir la réponse à une autre origine."""

    def __init__(self, get_response):
        self.get_response = get_response
        self.origines = set(settings.API_ORIGINES)

    def __call__(self, request):
        reponse = self.get_response(request)
        if request.headers.get("Origin") in self.origines:
            reponse["Access-Control-Allow-Origin"] = request.headers["Origin"]
        patch_vary_headers(reponse, ["Origin"])
        return reponse
