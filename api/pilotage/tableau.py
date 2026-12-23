"""Tableau de bord de l'admin : état des données et boutons de lancement."""
from django.db.models import Count, Max, Q
from django.utils import timezone

from prix.models import EtatBulletin, Indicateur

from . import seeds
from .commandes import COMMANDES, marquer_interrompus
from .models import Lancement, NomEnAttente, PrixAVerifier

JOURS_RETARD = 21


def environnement(request, *_):
    return ["Local", "info"]


def etat():
    b = EtatBulletin.objects.aggregate(
        charges=Count("pk", filter=Q(statut="ok")),
        erreurs=Count("pk", filter=Q(statut="erreur")),
        mis_de_cote=Count("pk", filter=Q(statut="mis_de_cote")),
        derniere=Max("semaine_fin", filter=Q(statut="ok")),
    )
    jours = (timezone.localdate() - b["derniere"]).days if b["derniere"] else None
    semaine = Indicateur.objects.aggregate(m=Max("semaine_debut"))["m"]
    de_la_semaine = Indicateur.objects.filter(semaine_debut=semaine)

    ecrits = seeds.verdicts()
    appliques = dict(PrixAVerifier.objects.filter(verification__isnull=False)
                     .values_list("cle", "verification"))
    # Verdicts écrits dans le CSV mais pas encore pris en compte par un dbt build.
    en_attente = sum(1 for c, l in ecrits.items() if appliques.get(c) != l["verdict"])
    en_attente += sum(1 for c in appliques if c not in ecrits)

    return {
        "derniere_semaine": b["derniere"], "jours": jours,
        "a_jour": jours is not None and jours <= JOURS_RETARD,
        "charges": b["charges"], "erreurs": b["erreurs"], "mis_de_cote": b["mis_de_cote"],
        "a_verifier": PrixAVerifier.objects.exclude(cle__in=list(ecrits)).count(),
        "verifies": len(ecrits),
        "verdicts_a_appliquer": en_attente,
        "noms": NomEnAttente.objects.count(),
        "semaine_alertes": semaine,
        "alertes": de_la_semaine.filter(alerte=True).count(),
        "comparables": de_la_semaine.filter(variation_4_semaines_pct__isnull=False).count(),
    }


def contexte(request, context):
    marquer_interrompus()
    context.update({
        "etat": etat(),
        "commandes": [{"nom": n, "libelle": l, "aide": a, "icone": i}
                      for n, (l, a, i, _) in COMMANDES.items()],
        "en_cours": Lancement.objects.filter(statut="en_cours").first(),
        "lancements": Lancement.objects.all()[:6],
        "desactive": {"disabled": "disabled"},
    })
    return context
