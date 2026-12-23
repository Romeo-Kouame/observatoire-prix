from django.utils.cache import patch_cache_control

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
