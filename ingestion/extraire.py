"""Lit un bulletin PDF de l'OCPV.

Chaque nombre est rattaché à sa colonne par sa POSITION dans la page, jamais par
son rang dans la ligne : une case vide ne décale donc rien.
"""
import io
import re
import unicodedata
from collections import Counter, defaultdict
from datetime import date

import pdfplumber

CHAMPS = ["section", "categorie", "produit", "region", "ville", "type_prix", "prix", "page"]
MOIS = {m: i for i, m in enumerate(
    ["JANVIER", "FEVRIER", "MARS", "AVRIL", "MAI", "JUIN", "JUILLET", "AOUT", "SEPTEMBRE",
     "OCTOBRE", "NOVEMBRE", "DECEMBRE"], 1)}
TYPES = {"MINI": "min", "MAXI": "max", "MOY": "moyen", "GROS": "gros", "DET": "detail"}
GRILLE = {"vertical_strategy": "lines", "horizontal_strategy": "lines"}
GRILLE_TOLERANCE = 3  # pt : tolérance d'alignement et de contact des traits (défaut de pdfplumber)
EPAISSEUR_MAX_BORDURE = 1.5  # pt
ECART_MILLIERS = 5  # pt : « 4 000 » a ~3 pt entre ses deux mots, deux cellules voisines ~10
SECTION = r"PRODUITS\s+VIVRIERS\s+D.ORIGINE\s+(VEGETALE|ANIMALE|HALIEUTIQUE)"


def sans_accent(s):
    s = unicodedata.normalize("NFD", s)
    return "".join(c for c in s if unicodedata.category(c) != "Mn").upper()


def propre(s):
    s = (s or "").replace("’", "'")
    s = re.sub(r"\s*-\s*\n\s*|\s+-\s+", "-", s)  # "San-\nPedro" -> "San-Pedro"
    return " ".join(s.split())


def pas_un_fond(objet):
    """Écarte les fonds de cellule : rectangles pleins, sans trait, plus épais qu'une bordure.

    Les bulletins viennent de Word : chaque cellule a un fond, plus un fond intérieur en
    retrait derrière le texte. Pris pour des bordures, leurs bords créaient de fausses
    colonnes qui coupaient les en-têtes (« Pr | ix ») : les 97 bulletins étaient rejetés.
    """
    return not (objet.get("object_type") == "rect" and objet["fill"] and not objet["stroke"]
                and min(objet["width"], objet["height"]) > EPAISSEUR_MAX_BORDURE)


def nombres_imprimes(mots):
    """Nombres lus mot à mot, sans passer par les cellules : sert de contrôle indépendant.

    « 4 000 » fait deux mots : un groupe de 3 chiffres collé au nombre qui le précède sur
    la même ligne en est la suite.
    """
    lignes = []
    for m in sorted((m for m in mots if m["text"].isdigit()), key=lambda m: m["top"]):
        if lignes and m["top"] - lignes[-1][-1]["top"] < 1:
            lignes[-1].append(m)
        else:
            lignes.append([m])
    nombres = []
    for ligne in lignes:
        prec = None
        for m in sorted(ligne, key=lambda m: m["x0"]):
            if prec and len(m["text"]) == 3 and m["x0"] - prec["x1"] < ECART_MILLIERS:
                nombres[-1] = nombres[-1] * 1000 + int(m["text"])
            else:
                nombres.append(int(m["text"]))
            prec = m
    return sorted(nombres)


def tableaux(page):
    """Les tableaux de la page, chacun repris sur la page rognée à son cadre.

    Pour retrouver les cases, pdfplumber aligne les traits verticaux distants de 3 pt au plus,
    de proche en proche, sur TOUTE la page. Vu en page 6 de 2 vrais bulletins (2026) : quatre
    tableaux dont la colonne des noms finit à 219, 223, 219,5 et 225,5 pt ; les quatre traits
    finissaient à 222 pt, trop loin du dernier tableau pour fermer sa case « Prix mini ».
    Rogné à un seul tableau, ce tableau ne garde que ses propres traits.
    """
    marge = GRILLE_TOLERANCE
    for cadre in page.find_tables(GRILLE):
        x0, top, x1, bottom = cadre.bbox
        zone = (max(x0 - marge, page.bbox[0]), max(top - marge, page.bbox[1]),
                min(x1 + marge, page.bbox[2]), min(bottom + marge, page.bbox[3]))
        yield from page.crop(zone).find_tables(GRILLE)


def lire_semaine(texte):
    """'DU 29 DECEMBRE AU 04 JANVIER 2026' -> (2025-12-29, 2026-01-04)"""
    t = " ".join(sans_accent(texte).split())
    m = re.search(r"\bDU (\d{1,2})(?:ER)?(?: ([A-Z]+))?(?: (\d{4}))? "
                  r"AU (\d{1,2}) ([A-Z]+) (\d{4})", t)
    if not m:
        raise ValueError("semaine introuvable dans le document")
    j1, m1, a1, j2, m2, a2 = m.groups()
    fin = date(int(a2), MOIS[m2], int(j2))
    mois1 = MOIS[m1] if m1 else fin.month
    annee1 = int(a1) if a1 else fin.year - (mois1 > fin.month)
    return date(annee1, mois1, int(j1)), fin


def lire_region(texte):
    t = propre(texte)
    m = re.match(r"(.+?)\s*\((.+)\)$", t)
    if m:
        return m.group(1), m.group(2)
    return t, re.sub(r"^DISTRICT (DE |D')", "", t).capitalize()


def lire_type(texte):
    mots = sans_accent(propre(texte)).split()
    return TYPES.get(mots[1]) if len(mots) == 2 and mots[0] == "PRIX" else None


def lire_tableau(table):
    """Rend (lignes, anomalies) ; lignes = (categorie, produit, region, ville, type, prix)."""
    # Chaque cellule : (texte, x0, x1)
    grille = [[(txt, c[0], c[2]) for txt, c in zip(textes, rang.cells) if c]
              for textes, rang in zip(table.extract(), table.rows)]
    i_types = next((i for i, r in enumerate(grille) if any(lire_type(c[0]) for c in r)), None)
    if not i_types:
        return None, []  # cadre décoratif, pas un tableau de prix

    regions = [c for r in grille[:i_types] for c in r
               if propre(c[0]) and "SPECULATION" not in sans_accent(c[0])]
    colonnes, anomalies = [], []
    for txt, x0, x1 in grille[i_types]:
        if not lire_type(txt):
            continue
        centre = (x0 + x1) / 2
        dessus = [r for r in regions if r[1] <= centre <= r[2]]
        if len(dessus) != 1:
            anomalies.append(f"colonne sans région unique (x={centre:.0f})")
            continue
        colonnes.append((x0, x1, lire_region(dessus[0][0]), lire_type(txt)))
    if not colonnes:
        return None, anomalies

    debut = min(c[0] for c in colonnes)
    lignes, categorie = [], ""
    for rang in grille[i_types + 1:]:
        nom = propre(" ".join(t or "" for t, _, x1 in rang if x1 <= debut + 2))
        valeurs = [(propre(t), (x0 + x1) / 2) for t, x0, x1 in rang if x1 > debut + 2 and propre(t)]
        # Titre de catégorie : tout en capitales et sans aucune valeur
        if not valeurs:
            if nom and nom == nom.upper():
                categorie = nom
            continue
        if not nom:
            anomalies.append(f"valeurs sans produit : {[v for v, _ in valeurs]}")
        for txt, centre in valeurs:
            col = [c for c in colonnes if c[0] <= centre <= c[1]]
            brut = txt.replace(" ", "")
            if len(col) != 1 or not brut.isdigit():
                anomalies.append(f"{nom} : valeur illisible ou hors colonne {txt!r}")
                continue
            region, ville = col[0][2]
            lignes.append((categorie, nom, region, ville, col[0][3], int(brut)))
    return lignes, anomalies


def extraire(contenu):
    """bytes du PDF -> (semaine_debut, semaine_fin, lignes, erreurs, avertissements)"""
    lignes, erreurs, section = [], [], ""
    with pdfplumber.open(io.BytesIO(contenu)) as pdf:
        # Le gras de l'OCPV peut être simulé en imprimant deux fois le même texte
        pages = [p.dedupe_chars().filter(pas_un_fond) for p in pdf.pages]
        debut, fin = lire_semaine("\n".join(p.extract_text() or "" for p in pages))
        for page in pages:
            titres = [(m["top"], m["groups"][0]) for m in page.search(SECTION)]
            for table in tableaux(page):
                for haut, nom in titres:
                    if haut < table.bbox[1]:
                        section = nom.lower()
                trouve, anomalies = lire_tableau(table)
                erreurs += [f"p{page.page_number} {a}" for a in anomalies]
                if trouve is None:
                    continue
                # Contrôle indépendant : aucun nombre imprimé ne doit être perdu
                imprimes = nombres_imprimes(page.crop(table.bbox, strict=False).extract_words())
                if imprimes != sorted(l[5] for l in trouve):
                    erreurs.append(f"p{page.page_number} : {len(imprimes)} nombres imprimés, "
                                   f"{len(trouve)} extraits")
                for cat, prod, reg, ville, typ, prix in trouve:
                    lignes.append(dict(zip(CHAMPS, (
                        section, cat, prod, reg, ville, typ, prix, page.page_number))))
    if not lignes:
        erreurs.append("aucun prix extrait (PDF scanné ou nouveau format ?)")
    if (fin - debut).days != 6:
        erreurs.append(f"période inattendue : {debut} au {fin}")
    lignes, copies = dedoublonner(lignes)
    e, avertissements = controler(lignes)
    return debut, fin, lignes, erreurs + e, copies + avertissements


def dedoublonner(lignes):
    """Un même prix imprimé plusieurs fois à l'identique : on n'en garde qu'une copie.

    Vu dans 3 vrais bulletins : un bloc de poissons recopié plus haut dans le PDF, rangé à
    tort en section végétale ou animale. On garde la copie rangée dans la section où le
    produit apparaît le plus souvent dans le bulletin. Si les valeurs diffèrent, ou si la
    section ne permet pas de trancher, on garde tout : controler() signale le doublon.
    """
    sections, groupes = defaultdict(Counter), defaultdict(list)
    for l in lignes:
        sections[l["produit"]][l["section"]] += 1
        groupes[l["produit"], l["region"], l["type_prix"]].append(l)
    ecartees, messages = set(), set()
    for (produit, _, _), copies in groupes.items():
        if len(copies) < 2 or len({l["prix"] for l in copies}) > 1:
            continue
        (section, n), *autres = sections[produit].most_common()
        bonnes = [l for l in copies if l["section"] == section]
        if len(bonnes) != 1 or (autres and autres[0][1] == n):
            continue
        for l in copies:
            if l is not bonnes[0]:
                ecartees.add(id(l))
                messages.add(f"{produit} : ligne recopiée à l'identique p{l['page']} "
                             f"(section {l['section']}), copie de la p{bonnes[0]['page']} gardée")
    return [l for l in lignes if id(l) not in ecartees], sorted(messages)


def controler(lignes):
    """Cohérence interne d'un bulletin. Les prix aberrants, eux, sont marqués dans dbt."""
    erreurs, avert, groupes = [], [], defaultdict(dict)
    for l in lignes:
        g = groupes[l["produit"], l["region"]]
        if l["type_prix"] in g:
            erreurs.append(f"doublon : {l['produit']} / {l['region']} / {l['type_prix']}")
        g[l["type_prix"]] = l["prix"]
    for (prod, reg), g in groupes.items():
        if "min" in g or "max" in g or "moyen" in g:
            if set(g) == {"max", "moyen"}:
                # Vu dans de vrais bulletins : la case min est vide dans le PDF. On charge
                # sans rien inventer ; dbt marque le prix suspect (moyen publié douteux).
                avert.append(f"{prod} / {reg} : min absent, moyen publié douteux {g}")
            elif len(g) != 3:
                erreurs.append(f"{prod} / {reg} : triplet incomplet {g}")
            elif not g["min"] <= g["moyen"] <= g["max"]:
                avert.append(f"{prod} / {reg} : ordre min/moyen/max incohérent {g}")
        elif g.get("gros", 0) > g.get("detail", float("inf")):
            avert.append(f"{prod} / {reg} : gros plus cher que détail {g}")
    return erreurs, avert
