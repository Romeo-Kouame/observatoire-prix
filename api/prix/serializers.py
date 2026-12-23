from rest_framework import serializers

from .models import Indicateur, Prix, Produit, Region, Semaine, Tendance


class ProduitSerializer(serializers.ModelSerializer):
    class Meta:
        model = Produit
        fields = ["slug", "produit", "categorie", "section"]


class RegionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Region
        fields = ["slug", "region", "derniere_ville_relevee"]


class SemaineSerializer(serializers.ModelSerializer):
    class Meta:
        model = Semaine
        fields = ["semaine_debut", "semaine_fin", "annee", "numero_semaine",
                  "bulletin_disponible", "url"]


class AvecNoms(serializers.ModelSerializer):
    """Slug pour filtrer, nom pour lire : un export CSV se comprend sans autre fichier."""
    produit = serializers.SlugRelatedField(slug_field="slug", read_only=True)
    produit_nom = serializers.CharField(source="produit.produit", read_only=True)
    region = serializers.SlugRelatedField(slug_field="slug", read_only=True)
    region_nom = serializers.CharField(source="region.region", read_only=True)


class PrixSerializer(AvecNoms):
    class Meta:
        model = Prix
        fields = ["semaine_debut", "produit", "produit_nom", "region", "region_nom", "ville",
                  "type_suivi", "prix_suivi", "prix_min", "prix_max", "prix_moyen",
                  "prix_gros", "prix_detail", "suspect", "verification"]


class IndicateurSerializer(AvecNoms):
    class Meta:
        model = Indicateur
        fields = ["semaine_debut", "produit", "produit_nom", "region", "region_nom",
                  "type_suivi", "prix_suivi", "suspect", "verification", "prix_4_semaines_avant",
                  "variation_4_semaines_pct", "comparable", "mediane_autres_regions",
                  "ecart_autres_regions_pct", "alerte"]


class TendanceSerializer(serializers.ModelSerializer):
    produit = serializers.SlugRelatedField(slug_field="slug", read_only=True)
    produit_nom = serializers.CharField(source="produit.produit", read_only=True)
    categorie = serializers.CharField(source="produit.categorie", read_only=True)

    class Meta:
        model = Tendance
        fields = ["semaine_debut", "produit", "produit_nom", "categorie", "type_suivi",
                  "nb_regions", "prix_median", "prix_min_regions", "prix_max_regions",
                  "nb_regions_comparables", "variation_4_semaines_pct",
                  "nb_alertes_regionales", "alerte"]


class SanteSerializer(serializers.Serializer):
    statut = serializers.ChoiceField(["a_jour", "en_retard", "vide"])
    derniere_semaine_chargee = serializers.DateField(allow_null=True)
    jours_depuis = serializers.IntegerField(allow_null=True)
    bulletins_charges = serializers.IntegerField()
    bulletins_ecartes = serializers.IntegerField()
    derniere_reception = serializers.DateTimeField(allow_null=True)


# --- Paramètres d'URL : validés ici, pour renvoyer un 400 clair plutôt qu'un 500. ---

class FiltresPrix(serializers.Serializer):
    produit = serializers.SlugRelatedField(slug_field="slug", queryset=Produit.objects.all(),
                                           required=False, help_text="Slug, voir /produits/")
    region = serializers.SlugRelatedField(slug_field="slug", queryset=Region.objects.all(),
                                          required=False, help_text="Slug, voir /regions/")
    du = serializers.DateField(required=False, help_text="Semaines commençant à partir de")
    au = serializers.DateField(required=False, help_text="Semaines commençant au plus tard")

    def validate(self, donnees):
        if "du" in donnees and "au" in donnees and donnees["du"] > donnees["au"]:
            raise serializers.ValidationError("« du » doit précéder « au ».")
        return donnees


class FiltresComparaison(serializers.Serializer):
    produit = serializers.SlugRelatedField(slug_field="slug", queryset=Produit.objects.all())
    semaine = serializers.DateField(required=False,
                                    help_text="Lundi de la semaine ; par défaut la dernière "
                                              "semaine où le produit est relevé")


class FiltresAlertes(serializers.Serializer):
    semaine = serializers.DateField(required=False,
                                    help_text="Lundi de la semaine ; par défaut la dernière")


class FiltresTendances(serializers.Serializer):
    produit = serializers.SlugRelatedField(
        slug_field="slug", queryset=Produit.objects.all(), required=False,
        help_text="Avec un produit : tout son historique (courbe). Sans : une semaine.")
    semaine = serializers.DateField(required=False,
                                    help_text="Lundi de la semaine ; par défaut la dernière")
