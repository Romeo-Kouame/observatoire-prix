"""Modèles en lecture sur les tables construites par dbt (schéma analytique).

managed = False : Django ne crée ni ne modifie jamais ces tables. dbt en est le seul
propriétaire, Django ne fait que les lire. Le guillemet dans db_table fait écrire à Django
"analytique"."dim_produit" dans le SQL.
"""
from django.db import models


def table(nom):
    return f'analytique"."{nom}'


class Produit(models.Model):
    produit_id = models.TextField(primary_key=True)
    slug = models.TextField(unique=True)
    produit = models.TextField()
    categorie = models.TextField(null=True)
    section = models.TextField(null=True)

    class Meta:
        managed = False
        db_table = table("dim_produit")
        ordering = ["produit"]


class Region(models.Model):
    region_id = models.TextField(primary_key=True)
    slug = models.TextField(unique=True)
    region = models.TextField()
    derniere_ville_relevee = models.TextField(null=True)

    class Meta:
        managed = False
        db_table = table("dim_region")
        ordering = ["region"]


class Semaine(models.Model):
    semaine_debut = models.DateField(primary_key=True)
    semaine_fin = models.DateField()
    annee = models.IntegerField()
    numero_semaine = models.IntegerField()
    bulletin_disponible = models.BooleanField()
    url = models.TextField(null=True)

    class Meta:
        managed = False
        db_table = table("dim_semaine")
        ordering = ["-semaine_debut"]


class Prix(models.Model):
    """Grain : une semaine x un produit x une région (fct_prix)."""
    pk = models.CompositePrimaryKey("semaine_debut", "produit_id", "region_id")
    semaine_debut = models.DateField()
    produit = models.ForeignKey(Produit, models.DO_NOTHING, db_column="produit_id")
    region = models.ForeignKey(Region, models.DO_NOTHING, db_column="region_id")
    ville = models.TextField(null=True)
    prix_min = models.IntegerField(null=True)
    prix_max = models.IntegerField(null=True)
    prix_moyen = models.IntegerField(null=True)
    prix_gros = models.IntegerField(null=True)
    prix_detail = models.IntegerField(null=True)
    prix_suivi = models.IntegerField(null=True)
    type_suivi = models.TextField(null=True)
    verification = models.TextField(null=True)
    suspect = models.BooleanField()

    class Meta:
        managed = False
        db_table = table("fct_prix")


class Indicateur(models.Model):
    """Variation sur 4 semaines et écart aux autres régions (indicateurs_hebdo)."""
    pk = models.CompositePrimaryKey("semaine_debut", "produit_id", "region_id")
    semaine_debut = models.DateField()
    produit = models.ForeignKey(Produit, models.DO_NOTHING, db_column="produit_id")
    region = models.ForeignKey(Region, models.DO_NOTHING, db_column="region_id")
    type_suivi = models.TextField()
    prix_suivi = models.IntegerField()
    verification = models.TextField(null=True)
    suspect = models.BooleanField()
    prix_4_semaines_avant = models.IntegerField(null=True)
    variation_4_semaines_pct = models.DecimalField(max_digits=10, decimal_places=1, null=True)
    mediane_autres_regions = models.FloatField(null=True)
    ecart_autres_regions_pct = models.DecimalField(max_digits=10, decimal_places=1, null=True)
    alerte = models.BooleanField()
    comparable = models.BooleanField(
        help_text="Les deux prix existent et aucun n'est suspect : seules ces régions entrent "
                  "dans la tendance nationale.")

    class Meta:
        managed = False
        db_table = table("indicateurs_hebdo")


class Tendance(models.Model):
    """Vue nationale d'un produit pour une semaine (tendances_nationales)."""
    pk = models.CompositePrimaryKey("semaine_debut", "produit_id")
    semaine_debut = models.DateField()
    produit = models.ForeignKey(Produit, models.DO_NOTHING, db_column="produit_id")
    type_suivi = models.TextField()
    nb_regions = models.IntegerField()
    prix_median = models.IntegerField()
    prix_min_regions = models.IntegerField()
    prix_max_regions = models.IntegerField()
    nb_regions_comparables = models.IntegerField()
    variation_4_semaines_pct = models.DecimalField(max_digits=10, decimal_places=1, null=True)
    nb_alertes_regionales = models.IntegerField()
    alerte = models.BooleanField()

    class Meta:
        managed = False
        db_table = table("tendances_nationales")


class EtatBulletin(models.Model):
    """Un bulletin reçu : chargé (ok), écarté à l'ingestion (erreur) ou retiré après la
    découverte d'un prix mal lu (mis_de_cote)."""
    sha256 = models.TextField(primary_key=True)
    semaine_debut = models.DateField(null=True)
    semaine_fin = models.DateField(null=True)
    nom_fichier = models.TextField()
    statut = models.TextField()
    recu_le = models.DateTimeField()
    url = models.TextField(null=True)

    class Meta:
        managed = False
        db_table = table("etat_bulletins")
