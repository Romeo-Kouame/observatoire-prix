"""Admin local : accès, vérification des prix et des noms, lancements."""
import csv
import sys
import time

import pytest
from django.urls import reverse

from pilotage import commandes, pdf
from pilotage import seeds as s
from pilotage.models import Lancement, NomEnAttente, PrixAVerifier

DEUX_BASES = pytest.mark.django_db(databases=["default", "donnees"])


def lignes(chemin):
    with open(chemin, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


# --- Accès ---

@DEUX_BASES
def test_connexion_obligatoire(client):
    r = client.get("/admin/")
    assert r.status_code == 302 and "/login/" in r["Location"]


@DEUX_BASES
def test_tableau_de_bord(admin_client, sql):
    r = admin_client.get("/admin/")
    assert r.status_code == 200
    etat = r.context["etat"]
    assert etat["charges"] == sql("select count(*) from analytique.etat_bulletins "
                                  "where statut = 'ok'")[0][0]
    assert etat["noms"] == sql("select count(*) from analytique.noms_en_attente")[0][0]
    for libelle, *_ in commandes.COMMANDES.values():
        assert libelle in r.content.decode()


@DEUX_BASES
def test_post_obligatoire_et_csrf(admin_client, client, django_user_model):
    assert admin_client.get(reverse("admin:pilotage_lancer", args=["tester"])).status_code == 405
    from django.test import Client
    strict = Client(enforce_csrf_checks=True)
    strict.force_login(django_user_model.objects.get(username="admin"))
    assert strict.post(reverse("admin:pilotage_lancer", args=["tester"])).status_code == 403


# --- Prix suspects ---

@DEUX_BASES
def test_liste_des_prix_suspects(admin_client, sql):
    r = admin_client.get(reverse("admin:pilotage_prixaverifier_changelist"))
    assert r.status_code == 200
    assert r.context["cl"].result_count == sql(
        "select count(*) from analytique.prix_a_verifier")[0][0]


@pytest.fixture
def un_prix(db):
    prix = PrixAVerifier.objects.first()
    if prix is None:
        pytest.skip("aucun prix suspect dans cette base")
    return prix


@DEUX_BASES
def test_fiche_et_image(admin_client, un_prix):
    r = admin_client.get(reverse("admin:pilotage_prixaverifier_change", args=[un_prix.pk]))
    assert r.status_code == 200 and "Votre verdict" in r.content.decode()
    image = admin_client.get(reverse("admin:pilotage_prix_image", args=[un_prix.pk]))
    assert image["Content-Type"] == "image/png" and image.content[:4] == b"\x89PNG"


@DEUX_BASES
def test_verdict_ecrit_remplace_et_retire(admin_client, seeds, un_prix):
    url = reverse("admin:pilotage_prix_verdict", args=[un_prix.pk])
    admin_client.post(url, {"verdict": "conforme", "note": "  vu\ndans le PDF "})
    admin_client.post(url, {"verdict": "aberrant"})
    ecrites = lignes(seeds / "verifications_prix.csv")
    assert len(ecrites) == 1
    assert ecrites[0] | {"verifie_le": ""} == {
        "semaine_debut": str(un_prix.semaine_debut), "produit": un_prix.produit,
        "region": un_prix.region, "prix_vu": str(un_prix.prix_suivi), "verdict": "aberrant",
        "note": "", "verifie_le": ""}
    admin_client.post(url, {"verdict": "retirer"})
    assert lignes(seeds / "verifications_prix.csv") == []


@DEUX_BASES
def test_verdict_inconnu_n_ecrit_rien(admin_client, seeds, un_prix):
    admin_client.post(reverse("admin:pilotage_prix_verdict", args=[un_prix.pk]),
                      {"verdict": "supprimer"})
    assert lignes(seeds / "verifications_prix.csv") == []


def test_ecriture_triee_et_note_nettoyee(seeds):
    class P:
        def __init__(self, semaine, produit):
            self.semaine_debut, self.produit, self.region, self.prix_suivi = (
                semaine, produit, "goh", 500)
    s.enregistrer_verdict(P("2026-02-02", "riz"), "conforme", "a\r\nb" + "x" * 400)
    s.enregistrer_verdict(P("2025-01-06", "mil"), "aberrant")
    ecrites = lignes(seeds / "verifications_prix.csv")
    assert [l["semaine_debut"] for l in ecrites] == ["2025-01-06", "2026-02-02"]
    assert ecrites[1]["note"].startswith("a b") and len(ecrites[1]["note"]) == s.NOTE_MAX


# --- Images des PDF ---

@DEUX_BASES
def test_case_retrouvee_dans_le_pdf(sql):
    """La case d'un prix est retrouvée dans son PDF (10 prix tirés de façon reproductible)."""
    tirage = sql("""select b.contenu, p.page, p.produit, p.region,
                           case when p.type_prix in ('gros', 'detail') then 'detail'
                                else 'moyen' end
                    from brut.prix p join brut.bulletins b using (sha256)
                    where b.statut = 'ok'
                    order by md5(p.sha256 || p.produit || p.region || p.type_prix) limit 10""")
    assert tirage
    for contenu, page, produit, region, type_suivi in tirage:
        png, trouve = pdf.image_prix(bytes(contenu), page, produit, region, type_suivi)
        assert png[:4] == b"\x89PNG" and trouve, (produit, region, page)


# --- Noms en attente ---

@DEUX_BASES
def test_nom_decide_dans_le_csv(admin_client, seeds):
    nom = NomEnAttente.objects.first()
    if nom is None:
        pytest.skip("aucun nom en attente dans cette base")
    assert admin_client.get(reverse("admin:pilotage_nomenattente_change",
                                    args=[nom.pk])).status_code == 200
    image = admin_client.get(reverse("admin:pilotage_nom_image", args=[nom.pk]))
    assert image.content[:4] == b"\x89PNG"
    url = reverse("admin:pilotage_nom_decider", args=[nom.pk])
    fichier = s.fichier_noms(nom.genre)
    avant = lignes(fichier)
    admin_client.post(url, {"nom_retenu": "  ", "note": "rien"})
    assert lignes(fichier) == avant
    admin_client.post(url, {"nom_retenu": "Nom choisi", "note": "décidé en test"})
    apres = lignes(fichier)
    retenu = [l for l in apres if s.cle_nom(l["nom_bulletin"]) == s.cle_nom(nom.nom_bulletin)]
    assert [(l["nom_retenu"], l["note"]) for l in retenu] == [("Nom choisi", "décidé en test")]
    assert len(apres) == len(avant) + (nom.statut == "inconnu")


@pytest.mark.parametrize("fin", [b"\n", b"\r\n"])
def test_reecriture_des_seeds_sans_diff(seeds, fin):
    """Relire puis réécrire un seed ne change aucun octet, fins de ligne comprises (Git peut
    les mettre en CRLF sous Windows) : le diff ne montre que la décision prise."""
    for nom in ("noms_produits.csv", "noms_regions.csv"):
        (seeds / nom).write_bytes((seeds / nom).read_bytes().replace(b"\r\n", b"\n")
                                  .replace(b"\n", fin))
        avant = (seeds / nom).read_bytes()
        champs, contenu = s._lire(seeds / nom)
        s._ecrire(seeds / nom, champs, contenu)
        assert (seeds / nom).read_bytes() == avant


@DEUX_BASES
def test_cle_identique_a_la_macro_dbt(sql):
    noms = ["Œuf de pintade", "AGNEBYE  TIASSA", "Maïs-grain (sec)", "District d'Abidjan"]
    for nom in noms:
        attendu = sql("select trim(regexp_replace(translate(replace(lower(%s), 'œ', 'oe'), "
                      "'àâäéèêëîïôöùûüç', 'aaaeeeeiioouuuc'), '[^a-z0-9]+', ' ', 'g'))", nom)
        assert s.cle_nom(nom) == attendu[0][0]


# --- Lancements ---

def attendre_fin(pk, delai=20):
    fin = time.monotonic() + delai
    while time.monotonic() < fin:
        lancement = Lancement.objects.get(pk=pk)
        if lancement.statut != "en_cours":
            return lancement
        time.sleep(0.1)
    raise AssertionError("le lancement ne finit pas")


@pytest.fixture
def commandes_factices(monkeypatch):
    py = sys.executable
    monkeypatch.setattr(commandes, "COMMANDES", {
        "ok": ("Essai", "", "", [[py, "-c", "print('bonjour')"], [py, "-c", "print('suite')"]]),
        "ko": ("Échec", "", "", [[py, "-c", "import sys; sys.exit(3)"],
                                 [py, "-c", "print('jamais')"]]),
        "long": ("Long", "", "", [[py, "-c", "import time; time.sleep(2)"]]),
    })
    monkeypatch.setattr("pilotage.admin.COMMANDES", commandes.COMMANDES)


@pytest.mark.django_db(transaction=True)
def test_lancement_reussi_avec_journal(admin_client, commandes_factices):
    r = admin_client.post(reverse("admin:pilotage_lancer", args=["ok"]))
    lancement = attendre_fin(Lancement.objects.get().pk)
    assert r["Location"] == reverse("admin:pilotage_lancement_change", args=[lancement.pk])
    assert lancement.statut == "reussi" and lancement.code_retour == 0
    assert "bonjour" in lancement.journal() and "suite" in lancement.journal()
    d = admin_client.get(reverse("admin:pilotage_journal", args=[lancement.pk])).json()
    assert d["fini"] and "bonjour" in d["journal"]


@pytest.mark.django_db(transaction=True)
def test_echec_arrete_les_etapes_suivantes(admin_client, commandes_factices):
    admin_client.post(reverse("admin:pilotage_lancer", args=["ko"]))
    lancement = attendre_fin(Lancement.objects.get().pk)
    assert lancement.statut == "echec" and lancement.code_retour == 3
    assert "jamais" not in lancement.journal()


@pytest.mark.django_db(transaction=True, databases=["default", "donnees"])
def test_une_seule_commande_a_la_fois(admin_client, commandes_factices):
    admin_client.post(reverse("admin:pilotage_lancer", args=["long"]))
    r = admin_client.post(reverse("admin:pilotage_lancer", args=["ok"]), follow=True)
    assert "tourne déjà" in r.content.decode()
    assert Lancement.objects.count() == 1
    attendre_fin(Lancement.objects.get().pk)


@pytest.mark.django_db(transaction=True)
def test_commande_hors_liste_refusee(admin_client):
    r = admin_client.post(reverse("admin:pilotage_lancer", args=["rm"]))
    assert r.status_code == 404 and not Lancement.objects.exists()


@pytest.mark.django_db(transaction=True, databases=["default", "donnees"])
def test_lancement_coupe_par_un_redemarrage(admin_client):
    perdu = Lancement.objects.create(commande="tester", libelle="Tests", lance_par="admin")
    admin_client.get("/admin/")
    perdu.refresh_from_db()
    assert perdu.statut == "interrompu"
