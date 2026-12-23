"""Chaque réponse de l'API est comparée à une requête SQL directe sur les tables dbt.
Aucune valeur n'est écrite en dur : les tests passent sur les vrais bulletins comme sur
les répliques de la CI."""
import csv
import io
from datetime import date
from statistics import median

import pytest
from django.db import DatabaseError, connection, transaction

pytestmark = pytest.mark.django_db

V1 = "/api/v1"


def lire(client, url, statut=200):
    r = client.get(V1 + url)
    assert r.status_code == statut, r.content
    return r.json()


@pytest.mark.parametrize("url, table", [
    ("/produits/", "dim_produit"), ("/regions/", "dim_region"), ("/semaines/", "dim_semaine")])
def test_listes_completes_avec_source(client, sql, url, table):
    d = lire(client, url)
    assert d["total"] == sql(f"select count(*) from analytique.{table}")[0][0] > 0
    assert len(d["resultats"]) == d["total"]
    assert "OCPV" in d["source"] and "nos calculs" in d["avertissement"]


def test_historique_conforme_a_la_base(client, sql):
    produit, region, slug_p, slug_r = sql("""
        select f.produit_id, f.region_id, p.slug, r.slug
        from analytique.fct_prix f join analytique.dim_produit p using (produit_id)
        join analytique.dim_region r using (region_id)
        group by 1, 2, 3, 4 order by count(*) desc, 1, 2 limit 1""")[0]
    attendu = sql("""select semaine_debut, prix_suivi, type_suivi, suspect, verification
                     from analytique.fct_prix where produit_id = %s and region_id = %s
                     order by semaine_debut""", produit, region)
    d = lire(client, f"/prix/?produit={slug_p}&region={slug_r}&taille=5000")
    obtenu = [(date.fromisoformat(p["semaine_debut"]), p["prix_suivi"], p["type_suivi"],
               p["suspect"], p["verification"]) for p in d["resultats"]]
    assert obtenu == attendu


def test_pagination(client, sql):
    total = sql("select count(*) from analytique.fct_prix")[0][0]
    d = lire(client, "/prix/?taille=10&page=2")
    assert d["total"] == total and len(d["resultats"]) == 10
    assert "page=3" in d["suivant"] and d["precedent"]


def test_filtre_par_periode(client, sql):
    du, au = sql("""select min(semaine_debut) + 7, max(semaine_debut) - 7
                    from analytique.fct_prix""")[0]
    attendu = sql("""select count(*) from analytique.fct_prix
                     where semaine_debut between %s and %s""", du, au)[0][0]
    d = lire(client, f"/prix/?du={du}&au={au}&taille=1")
    assert d["total"] == attendu


@pytest.mark.parametrize("url", [
    "/prix/?produit=inconnu", "/prix/?region=inconnue", "/prix/?du=hier",
    "/prix/?du=2026-02-01&au=2026-01-01", "/comparaison/", "/alertes/?semaine=31-12-2025",
    "/tendances/?produit=inconnu", "/tendances/?semaine=demain"])
def test_parametre_invalide_400(client, url):
    lire(client, url, 400)


def test_export_csv(client, sql):
    produit, slug, n = sql("""select produit_id, slug, (select count(*) from analytique.fct_prix f
                                  where f.produit_id = p.produit_id)
                              from analytique.dim_produit p order by slug limit 1""")[0]
    r = client.get(f"{V1}/prix/?produit={slug}&format=csv")
    assert r.status_code == 200 and r["Content-Type"].startswith("text/csv")
    assert "attachment" in r["Content-Disposition"]
    texte = r.content.decode("utf-8")
    assert texte.startswith("\ufeff")  # pour qu'Excel lise les accents
    lignes = list(csv.DictReader(io.StringIO(texte[1:])))
    assert len(lignes) == n
    assert {l["produit"] for l in lignes} == {slug}
    assert {l["suspect"] for l in lignes} <= {"true", "false"}


def test_csv_trop_gros_repond_en_json(client, monkeypatch):
    monkeypatch.setattr("prix.views.LIMITE_CSV", 5)
    r = client.get(f"{V1}/prix/?format=csv")
    assert r.status_code == 400 and r["Content-Type"] == "application/json"
    assert "filtrez" in r.json()["format"]


def test_comparaison_derniere_semaine(client, sql):
    produit, slug = sql("select produit_id, slug from analytique.dim_produit "
                        "order by slug limit 1")[0]
    semaine = sql("select max(semaine_debut) from analytique.indicateurs_hebdo "
                  "where produit_id = %s", produit)[0][0]
    attendu = sql("""select r.slug, i.prix_suivi from analytique.indicateurs_hebdo i
                     join analytique.dim_region r using (region_id)
                     where produit_id = %s and semaine_debut = %s
                     order by prix_suivi, r.region""", produit, semaine)
    d = lire(client, f"/comparaison/?produit={slug}")
    assert d["semaine"] == semaine.isoformat() and d["produit"] == slug
    assert [(l["region"], l["prix_suivi"]) for l in d["resultats"]] == attendu


def test_comparaison_memes_regions_que_la_tendance(client, sql):
    """Le site dessine un point par région comparable : ce sont exactement les régions dont
    la médiane donne la variation nationale."""
    semaine, slug, nb, variation = sql("""
        select t.semaine_debut, p.slug, t.nb_regions_comparables, t.variation_4_semaines_pct
        from analytique.tendances_nationales t join analytique.dim_produit p using (produit_id)
        where t.variation_4_semaines_pct is not null
        order by t.nb_regions_comparables desc, t.semaine_debut desc, p.slug limit 1""")[0]
    d = lire(client, f"/comparaison/?produit={slug}&semaine={semaine}")
    retenues = [l["variation_4_semaines_pct"] for l in d["resultats"] if l["comparable"]]
    assert len(retenues) == nb
    assert abs(median(retenues) - float(variation)) <= 0.051


def test_alertes_de_la_semaine(client, sql):
    semaine = sql("""select semaine_debut from analytique.indicateurs_hebdo
                     group by 1 order by count(*) filter (where alerte) desc, 1 desc
                     limit 1""")[0][0]
    alertes, comparables = sql("""select count(*) filter (where alerte),
                                         count(variation_4_semaines_pct)
                                  from analytique.indicateurs_hebdo
                                  where semaine_debut = %s""", semaine)[0]
    d = lire(client, f"/alertes/?semaine={semaine}")
    assert len(d["resultats"]) == alertes and d["prix_comparables"] == comparables
    assert all(l["alerte"] and not l["suspect"] for l in d["resultats"])
    variations = [l["variation_4_semaines_pct"] for l in d["resultats"]]
    assert variations == sorted(variations, reverse=True)


def test_alertes_par_defaut_derniere_semaine(client, sql):
    derniere = sql("select max(semaine_debut) from analytique.indicateurs_hebdo")[0][0]
    assert lire(client, "/alertes/")["semaine"] == derniere.isoformat()


def test_tendances_de_la_derniere_semaine(client, sql):
    semaine = sql("select max(semaine_debut) from analytique.tendances_nationales")[0][0]
    attendu = sql("""select p.slug, t.variation_4_semaines_pct, t.alerte
                     from analytique.tendances_nationales t
                     join analytique.dim_produit p using (produit_id)
                     where semaine_debut = %s
                     order by t.variation_4_semaines_pct desc nulls last, p.produit""", semaine)
    d = lire(client, "/tendances/")
    assert d["semaine"] == semaine.isoformat() and d["produit"] is None
    obtenu = [(l["produit"], l["variation_4_semaines_pct"], l["alerte"]) for l in d["resultats"]]
    assert obtenu == [(s, None if v is None else float(v), a) for s, v, a in attendu]


def test_tendances_historique_d_un_produit(client, sql):
    slug, = sql("""select p.slug from analytique.tendances_nationales t
                   join analytique.dim_produit p using (produit_id)
                   group by 1 order by count(*) desc, 1 limit 1""")[0]
    attendu = sql("""select semaine_debut, prix_median, type_suivi
                     from analytique.tendances_nationales t
                     join analytique.dim_produit p using (produit_id)
                     where p.slug = %s order by semaine_debut""", slug)
    d = lire(client, f"/tendances/?produit={slug}")
    assert d["semaine"] is None and d["produit"] == slug
    assert [(date.fromisoformat(l["semaine_debut"]), l["prix_median"], l["type_suivi"])
            for l in d["resultats"]] == attendu


def test_cors_seulement_pour_le_site(client, settings):
    site = "http://localhost:3000"
    r = client.get(f"{V1}/regions/", headers={"origin": site})
    assert r["Access-Control-Allow-Origin"] == site and "Origin" in r["Vary"]
    autre = client.get(f"{V1}/regions/", headers={"origin": "https://ailleurs.example"})
    assert not autre.has_header("Access-Control-Allow-Origin")
    erreur = client.get(f"{V1}/prix/?produit=inconnu", headers={"origin": site})
    assert erreur["Access-Control-Allow-Origin"] == site  # le site peut lire l'erreur


def test_sante(client, sql):
    charges, ecartes, derniere = sql("""
        select count(*) filter (where statut = 'ok'), count(*) filter (where statut <> 'ok'),
               max(semaine_fin) filter (where statut = 'ok') from analytique.etat_bulletins""")[0]
    d = lire(client, "/sante/")
    assert (d["bulletins_charges"], d["bulletins_ecartes"]) == (charges, ecartes)
    assert d["derniere_semaine_chargee"] == derniere.isoformat()
    assert d["statut"] == ("a_jour" if d["jours_depuis"] <= 21 else "en_retard")


def test_cache_et_etag(client):
    r = client.get(f"{V1}/regions/")
    cache = set(r["Cache-Control"].split(", "))
    # s-maxage : sans lui, le CDN de Vercel ne garde rien et chaque visite touche la base.
    assert {"public", "max-age=3600", "s-maxage=3600", "stale-if-error=86400"} <= cache
    assert r.has_header("ETag")
    assert client.get(f"{V1}/regions/", headers={"if-none-match": r["ETag"]}).status_code == 304


def test_erreur_400_jamais_en_cache(client):
    assert not client.get(f"{V1}/prix/?produit=inconnu").has_header("Cache-Control")


def test_adresse_inconnue_en_json(client):
    assert "docs" in client.get("/nimporte/").json()["detail"]


def test_admin_absent_de_l_api_publique(client):
    """L'admin n'existe que dans config.settings_admin, jamais déployé."""
    assert client.get("/admin/").status_code == 404


def test_documentation(client):
    assert client.get(f"{V1}/schema/").status_code == 200
    assert client.get(f"{V1}/docs/").status_code == 200


def test_limite_de_requetes(client):
    codes = [client.get(f"{V1}/regions/").status_code for _ in range(61)]
    assert codes[:60] == [200] * 60 and codes[60] == 429


@pytest.mark.parametrize("requete", [
    "delete from analytique.fct_prix",
    "update analytique.dim_produit set produit = 'x'",
    "create table analytique.intrus (x int)",
    "select count(*) from brut.prix",
    "select count(*) from brut.bulletins",
    "select count(*) from analytique.prix_a_verifier",
    "select count(*) from analytique.noms_en_attente",
])
def test_role_api_en_lecture_seule(requete):
    """Défense en profondeur : même une faille dans le code de l'API ne pourrait rien
    modifier, ni lire les PDF et messages d'erreur gardés dans brut."""
    with pytest.raises(DatabaseError) as erreur:
        with transaction.atomic(), connection.cursor() as cur:
            cur.execute(requete)
    assert erreur.value.__cause__.sqlstate == "42501"  # insufficient_privilege
