"""Écriture des seeds dbt depuis l'admin. Les CSV restent la référence : l'admin les modifie,
on relit `git diff dbt/seeds`, puis `dbt build` et un commit les appliquent."""
import csv
import io
import os
import re
from datetime import date
from functools import lru_cache

from django.conf import settings

CHAMPS_VERDICT = ["semaine_debut", "produit", "region", "prix_vu", "verdict", "note",
                  "verifie_le"]
VERDICTS = {
    "conforme": "Conforme au PDF",
    "aberrant": "Aberrant (faute probable de l'OCPV)",
    "lecture_fausse": "Lecture fausse (notre extraction)",
}
NOTE_MAX = 300


def cle_nom(texte):
    """Même clé que la macro dbt cle() : sans accent, sans casse, sans ponctuation."""
    s = texte.lower().replace("œ", "oe").translate(
        str.maketrans("àâäéèêëîïôöùûüç", "aaaeeeeiioouuuc"))
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def nettoyer(texte, longueur=NOTE_MAX):
    return " ".join((texte or "").split())[:longueur]


def _lire(chemin):
    with open(chemin, encoding="utf-8", newline="") as f:
        lecteur = csv.DictReader(f)
        return lecteur.fieldnames, list(lecteur)


def _fin_de_ligne(chemin):
    """Garde la fin de ligne du fichier : sous Windows, Git peut l'avoir mis en CRLF."""
    try:
        with open(chemin, "rb") as f:
            return "\r\n" if b"\r\n" in f.readline() else "\n"
    except FileNotFoundError:
        return "\n"


def _ecrire(chemin, champs, lignes):
    # Écriture atomique : un fichier à moitié écrit casserait dbt seed.
    tampon = io.StringIO()
    ecrivain = csv.DictWriter(tampon, fieldnames=champs, lineterminator=_fin_de_ligne(chemin))
    ecrivain.writeheader()
    ecrivain.writerows(lignes)
    temporaire = chemin.with_suffix(".tmp")
    temporaire.write_text(tampon.getvalue(), encoding="utf-8", newline="")
    os.replace(temporaire, chemin)
    _verdicts.cache_clear()


# --- Verdicts sur les prix ---

def fichier_verdicts():
    return settings.SEEDS / "verifications_prix.csv"


def cle_verdict(semaine, produit, region):
    return f"{semaine}|{produit}|{region}"


def verdicts():
    """{cle: ligne} : l'état des verdicts tel qu'écrit, avant tout dbt build. Relu seulement
    si le fichier a changé (la liste de l'admin l'interroge pour chaque ligne). La date de
    modification ne suffit pas : sous Windows elle n'avance que toutes les ~15 ms, d'où le
    vidage du cache à chaque écriture faite par l'admin."""
    chemin = fichier_verdicts()
    etat = chemin.stat()
    return dict(_verdicts(chemin, etat.st_mtime_ns, etat.st_size))


@lru_cache(maxsize=4)
def _verdicts(chemin, _date, _taille):
    _, lignes = _lire(chemin)
    return {cle_verdict(l["semaine_debut"], l["produit"], l["region"]): l for l in lignes}


def enregistrer_verdict(prix, verdict, note="", jour=None):
    if verdict not in VERDICTS:
        raise ValueError(f"verdict inconnu : {verdict}")
    lignes = verdicts()
    cle = cle_verdict(prix.semaine_debut, prix.produit, prix.region)
    lignes[cle] = {
        "semaine_debut": str(prix.semaine_debut), "produit": prix.produit,
        "region": prix.region, "prix_vu": str(prix.prix_suivi), "verdict": verdict,
        "note": nettoyer(note), "verifie_le": str(jour or date.today()),
    }
    # Trié par clé : un nouveau verdict donne un diff d'une ligne, facile à relire.
    _ecrire(fichier_verdicts(), CHAMPS_VERDICT, [lignes[c] for c in sorted(lignes)])
    return cle


def retirer_verdict(cle):
    lignes = verdicts()
    if lignes.pop(cle, None) is not None:
        _ecrire(fichier_verdicts(), CHAMPS_VERDICT, [lignes[c] for c in sorted(lignes)])


# --- Correspondance des noms ---

def fichier_noms(genre):
    return settings.SEEDS / ("noms_produits.csv" if genre == "produit" else "noms_regions.csv")


def noms_retenus(genre):
    _, lignes = _lire(fichier_noms(genre))
    return sorted({l["nom_retenu"] for l in lignes if l["nom_retenu"]})


def enregistrer_nom(genre, nom_bulletin, nom_retenu, note=""):
    """Remplace la ligne du même nom imprimé (à la clé près), sinon l'ajoute à la fin :
    l'ordre du fichier est gardé pour que le diff ne montre que le changement."""
    nom_retenu = nettoyer(nom_retenu, 100)
    if not nom_retenu:
        raise ValueError("le nom retenu est vide")
    champs, lignes = _lire(fichier_noms(genre))
    nouvelle = {"nom_bulletin": nom_bulletin, "nom_retenu": nom_retenu, "note": nettoyer(note)}
    for i, ligne in enumerate(lignes):
        if cle_nom(ligne["nom_bulletin"]) == cle_nom(nom_bulletin):
            lignes[i] = {**nouvelle, "nom_bulletin": ligne["nom_bulletin"]}
            break
    else:
        lignes.append(nouvelle)
    _ecrire(fichier_noms(genre), champs, lignes)
