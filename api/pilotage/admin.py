from django.contrib import admin, messages
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.contrib.auth.models import Group, User
from django.db import connections
from django.http import Http404, HttpResponse, HttpResponseNotAllowed, JsonResponse
from django.shortcuts import get_object_or_404, redirect
from django.urls import path, reverse
from unfold.admin import ModelAdmin
from unfold.contrib.filters.admin import RangeDateFilter
from unfold.decorators import display
from unfold.forms import AdminPasswordChangeForm, UserChangeForm, UserCreationForm

from . import pdf, seeds
from .commandes import COMMANDES, DejaEnCours, lancer
from .models import Lancement, NomEnAttente, PrixAVerifier

admin.site.unregister(Group)
admin.site.unregister(User)
admin.site.site_title = "Observatoire des prix"
admin.site.index_title = "Pilotage local"

COULEURS_VERDICT = {"conforme": "success", "aberrant": "warning", "lecture_fausse": "danger",
                    "a_verifier": "info"}


@admin.register(User)
class UtilisateurAdmin(BaseUserAdmin, ModelAdmin):
    form = UserChangeForm
    add_form = UserCreationForm
    change_password_form = AdminPasswordChangeForm


class LectureSeule:
    """Les tables dbt ne s'éditent pas : on lit, et les décisions partent dans les CSV."""

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


def post_seulement(vue):
    def enveloppe(request, *args, **kwargs):
        if request.method != "POST":
            return HttpResponseNotAllowed(["POST"])
        return vue(request, *args, **kwargs)
    return enveloppe


def contenu_pdf(sha256):
    """Le PDF tel que reçu, gardé dans brut (d'où le rôle propriétaire pour l'admin)."""
    with connections["donnees"].cursor() as cur:
        cur.execute("select contenu from brut.bulletins where sha256 = %s", [sha256])
        ligne = cur.fetchone()
    if not ligne:
        raise Http404("PDF introuvable")
    return bytes(ligne[0])


# --- Lancements ---

@admin.register(Lancement)
class LancementAdmin(LectureSeule, ModelAdmin):
    list_display = ["libelle", "debut", "duree", "statut_colore", "lance_par"]
    list_filter = ["statut", "commande"]
    fields = ["libelle", "lance_par", "debut", "fin", "duree", "statut", "code_retour"]
    readonly_fields = fields
    change_form_outer_after_template = "pilotage/journal.html"

    @display(description="statut", label={"en_cours": "info", "reussi": "success",
                                           "echec": "danger", "interrompu": "warning"})
    def statut_colore(self, obj):
        return obj.statut, obj.get_statut_display()

    @display(description="durée")
    def duree(self, obj):
        return obj.duree or "…"

    def get_urls(self):
        vue = self.admin_site.admin_view
        return [
            path("lancer/<str:nom>/", vue(post_seulement(self.lancer)),
                 name="pilotage_lancer"),
            path("<int:pk>/journal/", vue(self.journal), name="pilotage_journal"),
        ] + super().get_urls()

    def lancer(self, request, nom):
        if nom not in COMMANDES:
            return HttpResponse(status=404)
        try:
            lancement = lancer(nom, request.user.get_username())
        except DejaEnCours:
            messages.warning(request, "Une commande tourne déjà : attendez qu'elle finisse.")
            return redirect("admin:index")
        return redirect("admin:pilotage_lancement_change", lancement.pk)

    def journal(self, request, pk):
        lancement = get_object_or_404(Lancement, pk=pk)
        return JsonResponse({"statut": lancement.get_statut_display(),
                             "fini": lancement.statut != "en_cours",
                             "journal": lancement.journal()[-200_000:]})


# --- Prix suspects ---

class FiltreVerdict(admin.SimpleListFilter):
    """Lit le CSV, pas la table : un verdict compte dès qu'il est écrit."""
    title = "verdict"
    parameter_name = "verdict"

    def lookups(self, request, model_admin):
        return [("a_verifier", "À vérifier"), *seeds.VERDICTS.items()]

    def queryset(self, request, queryset):
        if not self.value():
            return queryset
        ecrits = seeds.verdicts()
        if self.value() == "a_verifier":
            return queryset.exclude(cle__in=list(ecrits))
        return queryset.filter(cle__in=[c for c, l in ecrits.items()
                                        if l["verdict"] == self.value()])


@admin.register(PrixAVerifier)
class PrixAVerifierAdmin(LectureSeule, ModelAdmin):
    list_display = ["semaine_debut", "produit_nom", "region_nom", "type_suivi", "prix_suivi",
                    "mediane", "ecart_autres_regions_pct", "verdict"]
    list_filter = [FiltreVerdict, "type_suivi", ("semaine_debut", RangeDateFilter),
                   "produit_nom", "region_nom"]
    list_filter_submit = True
    search_fields = ["produit_nom", "region_nom", "ville"]
    list_per_page = 50
    fieldsets = [
        ("Prix", {"fields": [("semaine_debut", "type_suivi"), ("produit_nom", "region_nom"),
                             "ville", ("prix_min", "prix_max", "prix_moyen"),
                             ("prix_gros", "prix_detail")]}),
        ("Comparaison", {"fields": [("prix_suivi", "mediane_autres_regions",
                                     "ecart_autres_regions_pct"), "verification"]}),
        ("Origine", {"fields": [("page", "produit_brut", "region_brut"), "sha256"],
                     "classes": ["collapse"]}),
    ]
    change_form_outer_before_template = "pilotage/verdict.html"

    @display(description="médiane autres régions")
    def mediane(self, obj):
        return None if obj.mediane_autres_regions is None else round(obj.mediane_autres_regions)

    @display(description="verdict", label=COULEURS_VERDICT)
    def verdict(self, obj):
        ligne = seeds.verdicts().get(obj.cle)
        if not ligne:
            return "a_verifier", "À vérifier"
        return ligne["verdict"], seeds.VERDICTS[ligne["verdict"]].split(" (")[0]

    def change_view(self, request, object_id, form_url="", extra_context=None):
        prix = get_object_or_404(PrixAVerifier, pk=object_id)
        ecrits = seeds.verdicts()
        suivant = (PrixAVerifier.objects.exclude(cle__in=[*ecrits, prix.cle])
                   .order_by("-semaine_debut", "produit_nom", "region_nom").first())
        extra = {"verdicts": seeds.VERDICTS, "verdict_actuel": ecrits.get(prix.cle),
                 "suivant": suivant, "reste": PrixAVerifier.objects.exclude(
                     cle__in=list(ecrits)).count()}
        return super().change_view(request, object_id, form_url, {**extra,
                                                                   **(extra_context or {})})

    def get_urls(self):
        vue = self.admin_site.admin_view
        return [
            path("<path:object_id>/image.png", vue(self.image), name="pilotage_prix_image"),
            path("<path:object_id>/verdict/", vue(post_seulement(self.juger)),
                 name="pilotage_prix_verdict"),
        ] + super().get_urls()

    def image(self, request, object_id):
        prix = get_object_or_404(PrixAVerifier, pk=object_id)
        png, _ = pdf.image_prix(contenu_pdf(prix.sha256), prix.page, prix.produit_brut,
                                prix.region_brut, prix.type_suivi)
        return HttpResponse(png, content_type="image/png")

    def juger(self, request, object_id):
        prix = get_object_or_404(PrixAVerifier, pk=object_id)
        verdict = request.POST.get("verdict")
        if verdict == "retirer":
            seeds.retirer_verdict(prix.cle)
            messages.info(request, "Verdict retiré du CSV.")
            return redirect("admin:pilotage_prixaverifier_change", prix.cle)
        if verdict not in seeds.VERDICTS:
            messages.error(request, "Verdict inconnu.")
            return redirect("admin:pilotage_prixaverifier_change", prix.cle)
        seeds.enregistrer_verdict(prix, verdict, request.POST.get("note", ""))
        messages.success(request, f"{prix} : « {seeds.VERDICTS[verdict]} » écrit dans "
                                  "verifications_prix.csv.")
        suivant = request.POST.get("suivant")
        if suivant and PrixAVerifier.objects.filter(pk=suivant).exists():
            return redirect("admin:pilotage_prixaverifier_change", suivant)
        return redirect(reverse("admin:pilotage_prixaverifier_changelist")
                        + "?verdict=a_verifier")


# --- Noms en attente ---

@admin.register(NomEnAttente)
class NomEnAttenteAdmin(LectureSeule, ModelAdmin):
    list_display = ["nom_bulletin", "genre", "statut_colore", "nom_retenu", "nb_semaines",
                    "premiere_semaine", "derniere_semaine"]
    list_filter = ["genre", "statut"]
    fields = [("nom_bulletin", "genre"), ("nom_retenu", "note"),
              ("nb_semaines", "premiere_semaine", "derniere_semaine"), "villes"]
    change_form_outer_before_template = "pilotage/nom.html"

    @display(description="statut", label={"inconnu": "danger", "a_valider": "warning"})
    def statut_colore(self, obj):
        return obj.statut, "Inconnu" if obj.statut == "inconnu" else "À valider"

    def change_view(self, request, object_id, form_url="", extra_context=None):
        nom = get_object_or_404(NomEnAttente, pk=object_id)
        extra = {"noms_retenus": seeds.noms_retenus(nom.genre)}
        return super().change_view(request, object_id, form_url, {**extra,
                                                                   **(extra_context or {})})

    def get_urls(self):
        vue = self.admin_site.admin_view
        return [
            path("<path:object_id>/image.png", vue(self.image), name="pilotage_nom_image"),
            path("<path:object_id>/decider/", vue(post_seulement(self.decider)),
                 name="pilotage_nom_decider"),
        ] + super().get_urls()

    def image(self, request, object_id):
        nom = get_object_or_404(NomEnAttente, pk=object_id)
        png, _ = pdf.image_nom(contenu_pdf(nom.sha256), nom.page, nom.nom_bulletin)
        return HttpResponse(png, content_type="image/png")

    def decider(self, request, object_id):
        nom = get_object_or_404(NomEnAttente, pk=object_id)
        try:
            seeds.enregistrer_nom(nom.genre, nom.nom_bulletin, request.POST.get("nom_retenu", ""),
                                  request.POST.get("note", ""))
        except ValueError as erreur:
            messages.error(request, f"Rien n'est écrit : {erreur}.")
            return redirect("admin:pilotage_nomenattente_change", nom.cle)
        messages.success(request, f"« {nom.nom_bulletin} » écrit dans "
                                  f"{seeds.fichier_noms(nom.genre).name}. Reconstruisez les "
                                  "tables pour l'appliquer.")
        return redirect("admin:pilotage_nomenattente_changelist")
