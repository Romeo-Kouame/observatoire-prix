from django.conf import settings
from django.db import models


class Lancement(models.Model):
    """Une commande du pipeline lancée depuis l'admin. Stocké dans le SQLite local."""
    STATUTS = [("en_cours", "En cours"), ("reussi", "Réussi"), ("echec", "Échec"),
               ("interrompu", "Interrompu")]
    commande = models.CharField(max_length=40)
    libelle = models.CharField(max_length=120)
    lance_par = models.CharField(max_length=150)
    debut = models.DateTimeField(auto_now_add=True)
    fin = models.DateTimeField(null=True, blank=True)
    statut = models.CharField(max_length=12, choices=STATUTS, default="en_cours")
    code_retour = models.IntegerField(null=True, blank=True)

    class Meta:
        ordering = ["-debut"]
        verbose_name = "lancement"

    def __str__(self):
        return f"{self.libelle} ({self.debut:%d/%m %H:%M})"

    @property
    def fichier_journal(self):
        return settings.JOURNAUX / f"{self.pk}.log"

    def journal(self):
        try:
            return self.fichier_journal.read_text(encoding="utf-8", errors="replace")
        except FileNotFoundError:
            return ""

    @property
    def duree(self):
        if self.fin:
            secondes = int((self.fin - self.debut).total_seconds())
            return f"{secondes // 60} min {secondes % 60:02} s"
        return None


class PrixAVerifier(models.Model):
    """Table dbt prix_a_verifier : lecture seule. Les verdicts vont dans le seed CSV."""
    cle = models.TextField(primary_key=True)
    semaine_debut = models.DateField("semaine")
    produit = models.TextField()
    produit_nom = models.TextField("produit")
    region = models.TextField()
    region_nom = models.TextField("région")
    ville = models.TextField(null=True)
    type_suivi = models.TextField("type de prix", null=True)
    prix_suivi = models.IntegerField("prix suivi", null=True)
    prix_min = models.IntegerField("min", null=True)
    prix_max = models.IntegerField("max", null=True)
    prix_moyen = models.IntegerField("moyen", null=True)
    prix_gros = models.IntegerField("gros", null=True)
    prix_detail = models.IntegerField("détail", null=True)
    mediane_autres_regions = models.FloatField("médiane des autres régions", null=True)
    ecart_autres_regions_pct = models.DecimalField("écart aux autres régions (%)",
                                                   max_digits=10, decimal_places=1, null=True)
    suspect = models.BooleanField()
    verification = models.TextField("verdict appliqué", null=True)
    sha256 = models.TextField()
    page = models.IntegerField()
    produit_brut = models.TextField()
    region_brut = models.TextField()

    class Meta:
        managed = False
        db_table = 'analytique"."prix_a_verifier'
        ordering = ["-semaine_debut", "produit_nom", "region_nom"]
        verbose_name = "prix suspect"
        verbose_name_plural = "prix suspects"

    def __str__(self):
        return f"{self.produit_nom}, {self.region_nom}, {self.semaine_debut:%d/%m/%Y}"


class NomEnAttente(models.Model):
    """Table dbt noms_en_attente : lecture seule. Les décisions vont dans les seeds CSV."""
    cle = models.TextField(primary_key=True)
    genre = models.TextField()
    nom_bulletin = models.TextField("nom imprimé")
    nom_retenu = models.TextField("nom retenu", null=True)
    note = models.TextField(null=True)
    statut = models.TextField()
    nb_semaines = models.IntegerField("semaines")
    premiere_semaine = models.DateField("première semaine")
    derniere_semaine = models.DateField("dernière semaine")
    villes = models.TextField(null=True)
    sha256 = models.TextField()
    page = models.IntegerField()

    class Meta:
        managed = False
        db_table = 'analytique"."noms_en_attente'
        ordering = ["genre", "nom_bulletin"]
        verbose_name = "nom en attente"
        verbose_name_plural = "noms en attente"

    def __str__(self):
        return self.nom_bulletin
