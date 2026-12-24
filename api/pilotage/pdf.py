"""Images de PDF pour l'admin : la case d'un prix, ou le nom imprimé, encadrés en rouge."""
import io

import pdfplumber

from ingestion import extraire as ox

RESOLUTION = 160
TYPES = {"moyen": ["min", "max", "moyen"], "detail": ["gros", "detail"]}


def localiser(table, produit, region, types):
    """Reprend la lecture de lire_tableau (position des colonnes sous chaque région) pour
    rendre l'emplacement des cases, ou None. Sert à l'affichage seulement."""
    grille = [[(t, c[0], c[2]) for t, c in zip(textes, rang.cells) if c]
              for textes, rang in zip(table.extract(), table.rows)]
    i_types = next((i for i, r in enumerate(grille) if any(ox.lire_type(c[0]) for c in r)),
                   None)
    if not i_types:
        return None
    regions = [c for r in grille[:i_types] for c in r
               if ox.propre(c[0]) and "SPECULATION" not in ox.sans_accent(c[0])]
    colonnes = []
    for txt, x0, x1 in grille[i_types]:
        if not ox.lire_type(txt):
            continue
        centre = (x0 + x1) / 2
        dessus = [r for r in regions if r[1] <= centre <= r[2]]
        if len(dessus) == 1:
            colonnes.append((x0, x1, ox.lire_region(dessus[0][0])[0], ox.lire_type(txt)))
    if not colonnes:
        return None
    debut = min(c[0] for c in colonnes)
    for i, rang in enumerate(grille[i_types + 1:], i_types + 1):
        nom = ox.propre(" ".join(t or "" for t, _, x1 in rang if x1 <= debut + 2))
        if nom != produit:
            continue
        cases = [(c[0], table.rows[i].bbox[1], c[1], table.rows[i].bbox[3])
                 for c in colonnes if c[2] == region and c[3] in types]
        if cases:
            return table.bbox, table.rows[i_types].bbox[3], table.rows[i].bbox, cases
    return None


def _png(image):
    sortie = io.BytesIO()
    image.save(sortie, format="PNG", optimize=True)
    return sortie.getvalue()


def image_prix(contenu, page, produit, region, type_suivi):
    """En-tête du tableau et ligne du produit, cases de la région encadrées. Si la case
    n'est pas retrouvée, la page entière (trouve=False)."""
    with pdfplumber.open(io.BytesIO(contenu)) as pdf:
        brute = pdf.pages[page - 1]
        filtree = brute.dedupe_chars().filter(ox.pas_un_fond)
        types = TYPES.get(type_suivi, [])
        trouve = next((loc for t in filtree.find_tables(ox.GRILLE)
                       if (loc := localiser(t, produit, region, types))), None)
        if not trouve:
            return _png(brute.to_image(resolution=RESOLUTION // 2).original), False
        (x0, haut, x1, _), _bas_entete, ligne, cases = trouve
        bas = ligne[3] + 1
        im = brute.crop((x0, haut, x1, bas)).to_image(resolution=RESOLUTION)
        for case in cases:
            im.draw_rect(case, stroke="red", fill=(0, 0, 0, 0), stroke_width=3)
        im.draw_rect((x0, ligne[1], x1, ligne[3]), stroke="orange", fill=(255, 165, 0, 40),
                     stroke_width=1)
        return _png(im.annotated), True


def image_nom(contenu, page, nom):
    """Page entière, chaque occurrence du nom imprimé encadrée."""
    with pdfplumber.open(io.BytesIO(contenu)) as pdf:
        brute = pdf.pages[page - 1]
        im = brute.to_image(resolution=RESOLUTION // 2 * 1.5)
        trouvees = brute.search(nom, regex=False, case=False) if nom else []
        for t in trouvees:
            im.draw_rect((t["x0"] - 2, t["top"] - 2, t["x1"] + 2, t["bottom"] + 2),
                         stroke="red", fill=(255, 0, 0, 30), stroke_width=3)
        return _png(im.annotated), bool(trouvees)
