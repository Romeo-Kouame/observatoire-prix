"""Lancement des commandes du pipeline depuis l'admin, en arrière-plan.

Seules les commandes de la liste ci-dessous peuvent tourner : rien de ce qu'envoie le
navigateur ne devient une ligne de commande. Il n'y a pas de bouton pour les PDF de
démonstration, qu'on ne mélange jamais aux vrais (règle 6).
"""
import os
import shutil
import subprocess
import sys
import threading
from pathlib import Path

from django.conf import settings
from django.db import connections
from django.utils import timezone

from .models import Lancement

PY = sys.executable
DBT = shutil.which("dbt", path=str(Path(sys.executable).parent)) or "dbt"
BUILD = [DBT, "build", "--project-dir", "dbt", "--profiles-dir", "dbt"]

# nom : (libellé, explication, icône, étapes). Une étape en échec arrête les suivantes.
COMMANDES = {
    "mettre_a_jour": (
        "Mettre à jour", ("Cherche les nouveaux bulletins sur le portail, puis reconstruit "
                          "les tables."), "cloud_download",
        [[PY, "-m", "ingestion", "telecharger"], BUILD]),
    "reconstruire": (
        "Reconstruire les tables", ("dbt build : seeds, modèles et tests. À lancer après "
                                    "des verdicts ou des noms validés."), "construction", [BUILD]),
    "rejouer": (
        "Rejouer les PDF", ("Relit tous les PDF stockés (environ 12 min) après une "
                            "correction de l'extraction, puis reconstruit."), "replay",
        [[PY, "-m", "ingestion", "rejouer"], BUILD]),
    "tester": (
        "Lancer les tests", "pytest : ingestion, API, puis cet admin.", "science",
        [[PY, "-m", "pytest", "-q"], [PY, "-m", "pytest", "-q", "api/pilotage"]]),
}

_verrou = threading.Lock()
_actifs = {}  # pk -> fil d'exécution de ce processus


class DejaEnCours(Exception):
    pass


def environnement():
    env = {**os.environ, "PYTHONIOENCODING": "utf-8", "PYTHONUNBUFFERED": "1",
           "DBT_USE_COLORS": "false", "NO_COLOR": "1"}
    # Sinon pytest lancerait les tests de l'API avec les réglages de l'admin.
    env.pop("DJANGO_SETTINGS_MODULE", None)
    return env


def marquer_interrompus():
    """Un lancement « en cours » inconnu de ce processus a été coupé par un redémarrage."""
    (Lancement.objects.filter(statut="en_cours").exclude(pk__in=list(_actifs))
     .update(statut="interrompu", fin=timezone.now()))


def lancer(nom, utilisateur):
    libelle, _, _, etapes = COMMANDES[nom]
    # Le verrou rend le contrôle et la création indivisibles : deux clics rapprochés ne
    # lancent pas deux commandes.
    with _verrou:
        marquer_interrompus()
        if Lancement.objects.filter(statut="en_cours").exists():
            raise DejaEnCours
        lancement = Lancement.objects.create(commande=nom, libelle=libelle,
                                             lance_par=utilisateur)
        fil = threading.Thread(target=_executer, args=(lancement.pk, etapes), daemon=True)
        _actifs[lancement.pk] = fil
        fil.start()
    return lancement


def _executer(pk, etapes):
    code = None
    try:
        settings.JOURNAUX.mkdir(exist_ok=True)
        with open(settings.JOURNAUX / f"{pk}.log", "w", encoding="utf-8") as journal:
            for etape in etapes:
                journal.write(f"$ {' '.join(Path(etape[0]).stem if i == 0 else a for i, a in enumerate(etape))}\n")
                journal.flush()
                processus = subprocess.Popen(etape, cwd=settings.RACINE, stdout=journal,
                                             stderr=subprocess.STDOUT, env=environnement())
                code = processus.wait()
                journal.write(f"\n[code de sortie : {code}]\n\n")
                journal.flush()
                if code:
                    break
    except Exception as erreur:  # noqa: BLE001 - le journal garde la cause, l'admin affiche « Échec »
        with open(settings.JOURNAUX / f"{pk}.log", "a", encoding="utf-8") as journal:
            journal.write(f"\nErreur au lancement : {erreur!r}\n")
        code = -1
    finally:
        Lancement.objects.filter(pk=pk).update(
            statut="reussi" if code == 0 else "echec", code_retour=code, fin=timezone.now())
        _actifs.pop(pk, None)
        connections.close_all()
