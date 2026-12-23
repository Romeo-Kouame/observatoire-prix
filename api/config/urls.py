from django.http import JsonResponse
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    path("api/v1/", include("prix.urls")),
    path("api/v1/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/v1/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="docs"),
]


# Hors des vues DRF, Django répondrait en HTML : on garde du JSON partout, sans détail
# technique. Le détail d'une erreur 500 part dans les journaux (LOGGING).
def introuvable(request, exception):
    return JsonResponse({"detail": "Adresse inconnue. La documentation est sur /api/v1/docs/."},
                        status=404)


def requete_invalide(request, exception):
    return JsonResponse({"detail": "Requête invalide."}, status=400)


def erreur_serveur(request):
    return JsonResponse({"detail": "Erreur interne, elle a été enregistrée."}, status=500)


handler400 = requete_invalide
handler404 = introuvable
handler500 = erreur_serveur
