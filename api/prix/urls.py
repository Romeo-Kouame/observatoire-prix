from django.urls import path

from . import views

urlpatterns = [
    path("", views.Racine.as_view(), name="racine"),
    path("produits/", views.Produits.as_view(), name="produits"),
    path("regions/", views.Regions.as_view(), name="regions"),
    path("semaines/", views.Semaines.as_view(), name="semaines"),
    path("prix/", views.ListePrix.as_view(), name="prix"),
    path("comparaison/", views.Comparaison.as_view(), name="comparaison"),
    path("alertes/", views.Alertes.as_view(), name="alertes"),
    path("tendances/", views.Tendances.as_view(), name="tendances"),
    path("sante/", views.Sante.as_view(), name="sante"),
]
