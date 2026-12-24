from datetime import date

import pytest
from reportlab.pdfgen import canvas

from ingestion import extraire as ox
from tests.repliques import CAS, MMM, R1, R2, R3, R4, creer, tableau


# word=True : fonds de cellule façon Word, comme dans les vrais bulletins. Avant correction,
# leurs bords étaient pris pour des bordures et les 97 vrais bulletins étaient rejetés.
@pytest.mark.parametrize("word", [False, True], ids=["bordures", "fonds_word"])
@pytest.mark.parametrize("nom", CAS)
def test_chaque_prix_est_au_bon_endroit(nom, word, tmp_path):
    f = tmp_path / "b.pdf"
    attendu = creer(f, *CAS[nom], word=word)
    _, _, lignes, erreurs, _ = ox.extraire(f.read_bytes())
    assert erreurs == []
    assert sorted((l["produit"], l["region"], l["type_prix"], l["prix"], l["page"])
                  for l in lignes) == attendu


def test_villes_categories_sections(tmp_path):
    f = tmp_path / "b.pdf"
    creer(f, *CAS["dec2026"])
    lignes = ox.extraire(f.read_bytes())[2]
    assert {("DISTRICT D'ABIDJAN", "Abidjan"), ("SAN-PEDRO", "San-Pedro"),
            ("GBÊKÊ", "Bouaké")} <= {(l["region"], l["ville"]) for l in lignes}
    assert {(l["section"], l["categorie"]) for l in lignes} == {
        ("vegetale", "CEREALES"), ("vegetale", "FECULENTS"), ("vegetale", "LEGUMES"),
        ("vegetale", "OLEAGINEUX"), ("animale", "PRODUITS ANIMAUX")}


@pytest.mark.parametrize("texte, debut, fin", [
    ("DU 07 AU 13 DÉCEMBRE 2026", date(2026, 12, 7), date(2026, 12, 13)),
    ("DU 27 AVRIL AU 03 MAI 2026", date(2026, 4, 27), date(2026, 5, 3)),
    ("DU 29 DECEMBRE AU 04 JANVIER 2026", date(2025, 12, 29), date(2026, 1, 4)),
    ("DU 29 DECEMBRE 2025 AU 04 JANVIER 2026", date(2025, 12, 29), date(2026, 1, 4)),
])
def test_semaine(texte, debut, fin):
    assert ox.lire_semaine(texte) == (debut, fin)


def test_separateur_de_milliers(tmp_path):
    """Vu en page 5 de 9 vrais bulletins (2025-2026) : « 4 000 » s'imprime en deux mots,
    que le contrôle « aucun nombre perdu » comptait à part."""
    f = tmp_path / "b.pdf"
    c = canvas.Canvas(str(f), pagesize=(842, 595))
    c.drawString(100, 570, "DU 04 AU 10 AOUT 2025")
    tableau(c, 45, ["GÔH (Gagnoa)", "GBÊKÊ (Bouaké)"], MMM,
            [("Maïs grain", [400, "4 000", "1 600", 250, 250, 250]),
             ("Igname kponan", [800, "1 030", 880, "1 000", "1 000", "1 000"])], word=True)
    c.save()
    _, _, lignes, erreurs, _ = ox.extraire(f.read_bytes())
    assert erreurs == []
    assert sorted(l["prix"] for l in lignes) == sorted(
        [400, 4000, 1600, 250, 250, 250, 800, 1030, 880, 1000, 1000, 1000])


def test_min_absent_charge_avec_avertissement(tmp_path):
    """Vu dans 8 vrais bulletins (ex. aubergine violette à Gôh, mai 2025) : case min vide,
    max et moyen imprimés. Ce cas seul n'écarte plus le bulletin ; dbt marque le prix
    suspect. Tout autre triplet incomplet reste une erreur (colonne peut-être mal lue)."""
    f = tmp_path / "b.pdf"
    c = canvas.Canvas(str(f), pagesize=(842, 595))
    c.drawString(100, 570, "DU 12 AU 18 MAI 2025")
    tableau(c, 45, ["GÔH (Gagnoa)"], MMM, [("Aubergine violette", [None, 780, 510]),
                                          ("Mil", [None, None, 500])], word=True)
    c.save()
    _, _, lignes, erreurs, avert = ox.extraire(f.read_bytes())
    assert len(erreurs) == 1 and "Mil" in erreurs[0] and "incomplet" in erreurs[0]
    assert any("Aubergine violette" in a and "min absent" in a for a in avert)
    assert sorted((l["produit"], l["type_prix"], l["prix"]) for l in lignes) == [
        ("Aubergine violette", "max", 780), ("Aubergine violette", "moyen", 510), ("Mil", "moyen", 500)]


def test_valeur_illisible_signalee(tmp_path):
    f = tmp_path / "b.pdf"
    c = canvas.Canvas(str(f), pagesize=(842, 595))
    c.drawString(100, 570, "DU 07 AU 13 DECEMBRE 2026")
    tableau(c, 45, ["GÔH (Gagnoa)"], MMM, [("Mil", ["5OO", 500, 500])])
    c.save()
    erreurs = ox.extraire(f.read_bytes())[3]
    # Un min illisible écarte toujours le bulletin, même si « min absent » seul ne le ferait pas
    assert any("5OO" in e for e in erreurs)


# Vu dans 3 vrais bulletins (mars 2024, nov. 2025, août 2026) : un bloc de poissons recopié
# à l'identique plus haut dans le PDF, rangé à tort sous « OLEAGINEUX » (section végétale).
THON = "Poisson congelé THON; 1500; 1300; 1300/1600/1470; 3030/3330/3170; 2000; 1200/1300/1270"


def bulletin_thon_recopie(f, copie):
    pages = [("VEGETALE", [(R1, "#OLEAGINEUX\n"
                                "Arachide décortiquée; 1400; 1000; 1000/1600/1300; 1000; 600; 800\n" + copie)]),
             ("HALIEUTIQUE", [(R1, "#PRODUITS HALIEUTIQUES\n"
                                   "Poisson congelé CHINCHARD; 1300; 1500; 1300/1600/1390; 1820/1960/1900; 1500; 1400\n"
                                   + THON),
                              # Comme dans les vrais bulletins, le thon figure dans plusieurs
                              # tableaux de la section halieutique (un par groupe de régions)
                              (R2, ("#PRODUITS HALIEUTIQUES\n"
                                    "Poisson congelé THON; 1600; 1700; 1400; 1700; 1500; 1500"))])]
    return creer(f, "DU 03 AU 09 NOVEMBRE 2025", pages, MMM, word=True)


def test_copie_identique_gardee_dans_la_bonne_section(tmp_path):
    f = tmp_path / "b.pdf"
    attendu = bulletin_thon_recopie(f, THON)
    _, _, lignes, erreurs, avert = ox.extraire(f.read_bytes())
    assert erreurs == []
    assert any("THON" in a and "p2" in a for a in avert)
    assert sorted((l["produit"], l["region"], l["type_prix"], l["prix"], l["page"]) for l in lignes) == [
        a for a in attendu if not (a[0] == "Poisson congelé THON" and a[4] == 2)]
    assert {l["section"] for l in lignes if "THON" in l["produit"]} == {"halieutique"}


def test_copie_differente_reste_une_erreur(tmp_path):
    f = tmp_path / "b.pdf"
    bulletin_thon_recopie(f, THON.replace("1500", "1600", 1))
    erreurs = ox.extraire(f.read_bytes())[3]
    assert erreurs and all("doublon" in e and "THON" in e for e in erreurs)


def test_tableaux_aux_traits_proches_sur_une_page(tmp_path):
    """Vu en page 6 de 2 vrais bulletins (4 mai et 23 novembre 2026) : quatre tableaux dont
    la colonne des noms finit à 219, 223, 219,5 et 225,5 pt. pdfplumber aligne les traits
    verticaux distants de 3 pt au plus, de proche en proche, sur toute la page : les quatre
    traits finissaient à 222 pt, trop loin du dernier tableau pour fermer sa case « Prix
    mini ». Les deux bulletins étaient écartés ; chaque tableau est maintenant lu seul."""
    f = tmp_path / "b.pdf"
    c = canvas.Canvas(str(f), pagesize=(842, 595))
    c.drawString(100, 570, "DU 04 AU 10 MAI 2026")
    y, attendu = 45, []
    for n, (regions, fin_noms) in enumerate(zip((R1, R2, R3, R4), (219.1, 223.0, 219.5, 225.5))):
        prix = [1000 + 100 * n + 10 * k for k in range(len(regions) * len(MMM))]
        y = tableau(c, y, regions, MMM, [("PRODUITS ANIMAUX", None), ("Viande de bœuf avec os", prix)],
                    word=True, nom_l=fin_noms - 60) + 14
        attendu += prix
    c.save()
    _, _, lignes, erreurs, _ = ox.extraire(f.read_bytes())
    assert erreurs == []
    assert sorted(l["prix"] for l in lignes) == sorted(attendu)
