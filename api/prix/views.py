from django.db.models import Count, F, Max, Q
from django.utils import timezone
from django.utils.cache import patch_cache_control
from drf_spectacular.utils import OpenApiParameter, extend_schema, inline_serializer
from rest_framework import generics, serializers
from rest_framework.exceptions import ValidationError
from rest_framework.renderers import JSONRenderer
from rest_framework.response import Response
from rest_framework.reverse import reverse
from rest_framework.views import APIView

from .models import EtatBulletin, Indicateur, Prix, Produit, Region, Semaine, Tendance
from .pagination import AVERTISSEMENT, SOURCE, enveloppe
from .rendus import CSVRenderer
from .serializers import (FiltresAlertes, FiltresComparaison, FiltresPrix,
                          FiltresTendances, IndicateurSerializer, PrixSerializer,
                          ProduitSerializer, RegionSerializer, SanteSerializer,
                          SemaineSerializer, TendanceSerializer)

# Au-delà, l'export pèserait plusieurs Mo pour un hébergement gratuit : on demande de filtrer.
# L'historique complet d'un produit (≈ 5 000 lignes) passe largement.
LIMITE_CSV = 20_000
# Les bulletins sont hebdomadaires mais l'OCPV en saute parfois : trois semaines sans
# nouveau bulletin, c'est un retard à regarder.
JOURS_RETARD = 21


def lire(filtres, request):
    f = filtres(data=request.query_params)
    f.is_valid(raise_exception=True)
    return f.validated_data


def avec_noms(lignes):
    return lignes.select_related("produit", "region")


def reponse_semaine(semaine, lignes, **autres):
    return Response(enveloppe(IndicateurSerializer(lignes, many=True).data,
                              semaine=semaine, **autres))


def schema_semaine(nom, **autres):
    return inline_serializer(nom, {
        "semaine": serializers.DateField(allow_null=True),
        **autres,
        "source": serializers.CharField(),
        "avertissement": serializers.CharField(),
        "resultats": IndicateurSerializer(many=True),
    })


class Racine(APIView):
    @extend_schema(exclude=True)
    def get(self, request):
        noms = ["produits", "regions", "semaines", "prix", "comparaison", "alertes",
                "tendances", "sante", "docs"]
        return Response({"liens": {n: reverse(n, request=request) for n in noms},
                         "source": SOURCE, "avertissement": AVERTISSEMENT})


class Produits(generics.ListAPIView):
    """Produits suivis, avec le libellé du bulletin le plus récent."""
    queryset = Produit.objects.all()
    serializer_class = ProduitSerializer


class Regions(generics.ListAPIView):
    """Régions relevées, avec la dernière ville de relevé."""
    queryset = Region.objects.all()
    serializer_class = RegionSerializer


class Semaines(generics.ListAPIView):
    """Calendrier complet, semaines sans bulletin comprises (bulletin_disponible = false)."""
    queryset = Semaine.objects.all()
    serializer_class = SemaineSerializer


@extend_schema(parameters=[
    FiltresPrix,
    OpenApiParameter("format", enum=["json", "csv"],
                     description=f"csv : export complet, sans pagination, {LIMITE_CSV} "
                                 "lignes au plus"),
])
class ListePrix(generics.ListAPIView):
    """Prix par semaine, produit et région. type_suivi dit quelle série suit prix_suivi :
    « detail » (jusqu'en août 2024) ou « moyen » (depuis février 2025). Ne comparez pas
    les deux séries entre elles."""
    serializer_class = PrixSerializer
    renderer_classes = [JSONRenderer, CSVRenderer]

    def get_queryset(self):
        f = lire(FiltresPrix, self.request)
        lignes = avec_noms(Prix.objects).order_by("semaine_debut", "produit__produit",
                                                  "region__region")
        if "produit" in f:
            lignes = lignes.filter(produit=f["produit"])
        if "region" in f:
            lignes = lignes.filter(region=f["region"])
        if "du" in f:
            lignes = lignes.filter(semaine_debut__gte=f["du"])
        if "au" in f:
            lignes = lignes.filter(semaine_debut__lte=f["au"])
        return lignes

    def list(self, request, *args, **kwargs):
        if request.accepted_renderer.format != "csv":
            return super().list(request, *args, **kwargs)
        lignes = self.get_queryset()
        if lignes.count() > LIMITE_CSV:
            raise ValidationError({"format": f"Plus de {LIMITE_CSV} lignes : filtrez par "
                                             "produit, région ou période."})
        reponse = Response(self.get_serializer(lignes, many=True).data)
        reponse["Content-Disposition"] = 'attachment; filename="prix.csv"'
        return reponse

    def get_renderer_context(self):
        return {**super().get_renderer_context(), "entetes": list(self.get_serializer().fields)}

    def finalize_response(self, request, response, *args, **kwargs):
        # Une erreur reste en JSON, même quand le CSV était demandé.
        if getattr(response, "exception", False):
            request.accepted_renderer = JSONRenderer()
            request.accepted_media_type = JSONRenderer.media_type
        return super().finalize_response(request, response, *args, **kwargs)


class Comparaison(APIView):
    """Un produit, une semaine : toutes les régions, du moins cher au plus cher."""

    @extend_schema(parameters=[FiltresComparaison], responses=schema_semaine("Comparaison"))
    def get(self, request):
        f = lire(FiltresComparaison, request)
        lignes = Indicateur.objects.filter(produit=f["produit"])
        semaine = f.get("semaine") or lignes.aggregate(m=Max("semaine_debut"))["m"]
        lignes = avec_noms(lignes.filter(semaine_debut=semaine)).order_by("prix_suivi",
                                                                          "region__region")
        return reponse_semaine(semaine, lignes, produit=f["produit"].slug)


class Alertes(APIView):
    """Hausses d'au moins 25 % sur 4 semaines, calculées par nous. Un prix suspect, ou
    comparé à un prix suspect, ne déclenche jamais d'alerte."""

    @extend_schema(parameters=[FiltresAlertes], responses=schema_semaine(
        "Alertes", prix_comparables=serializers.IntegerField(
            help_text="Prix de la semaine dont la variation est calculable. À 0, l'absence "
                      "d'alerte ne dit rien : le bulletin d'il y a 4 semaines manque.")))
    def get(self, request):
        f = lire(FiltresAlertes, request)
        semaine = (f.get("semaine")
                   or Indicateur.objects.aggregate(m=Max("semaine_debut"))["m"])
        de_la_semaine = Indicateur.objects.filter(semaine_debut=semaine)
        comparables = de_la_semaine.filter(variation_4_semaines_pct__isnull=False).count()
        lignes = avec_noms(de_la_semaine.filter(alerte=True))
        lignes = lignes.order_by("-variation_4_semaines_pct", "produit__produit",
                                 "region__region")
        return reponse_semaine(semaine, lignes, prix_comparables=comparables)


class Tendances(APIView):
    """Vue nationale : médiane des régions et variation sur 4 semaines (médiane des
    variations région par région). Sans produit : tous les produits d'une semaine, des plus
    fortes hausses aux plus fortes baisses. Avec un produit : tout son historique."""

    @extend_schema(parameters=[FiltresTendances], responses=inline_serializer("Tendances", {
        "semaine": serializers.DateField(allow_null=True),
        "produit": serializers.CharField(allow_null=True),
        "source": serializers.CharField(),
        "avertissement": serializers.CharField(),
        "resultats": TendanceSerializer(many=True),
    }))
    def get(self, request):
        f = lire(FiltresTendances, request)
        lignes = Tendance.objects.select_related("produit")
        produit = f.get("produit")
        if produit:
            lignes = lignes.filter(produit=produit)
        semaine = f.get("semaine")
        if semaine or not produit:
            semaine = semaine or Tendance.objects.aggregate(m=Max("semaine_debut"))["m"]
            lignes = lignes.filter(semaine_debut=semaine)
        if produit and not f.get("semaine"):
            lignes = lignes.order_by("semaine_debut")
        else:
            lignes = lignes.order_by(F("variation_4_semaines_pct").desc(nulls_last=True),
                                     "produit__produit")
        return Response(enveloppe(TendanceSerializer(lignes, many=True).data,
                                  semaine=semaine, produit=produit.slug if produit else None))


class Sante(APIView):
    """Fraîcheur des données, pour la surveillance. « en_retard » : aucun bulletin chargé
    depuis plus de 21 jours. Les bulletins écartés comptent aussi ceux retirés après la
    découverte d'un prix mal lu."""

    @extend_schema(responses=SanteSerializer)
    def get(self, request):
        b = EtatBulletin.objects.aggregate(
            charges=Count("pk", filter=Q(statut="ok")),
            ecartes=Count("pk", filter=~Q(statut="ok")),
            derniere=Max("semaine_fin", filter=Q(statut="ok")),
            reception=Max("recu_le"),
        )
        jours = (timezone.localdate() - b["derniere"]).days if b["derniere"] else None
        if jours is None:
            statut = "vide"
        else:
            statut = "a_jour" if jours <= JOURS_RETARD else "en_retard"
        reponse = Response(SanteSerializer({
            "statut": statut, "derniere_semaine_chargee": b["derniere"], "jours_depuis": jours,
            "bulletins_charges": b["charges"], "bulletins_ecartes": b["ecartes"],
            "derniere_reception": b["reception"],
        }).data)
        # Une minute, CDN compris : la surveillance voit vite une panne, et des appels
        # répétés ne réveillent pas la base à chaque fois.
        patch_cache_control(reponse, public=True, max_age=60, s_maxage=60)
        return reponse
