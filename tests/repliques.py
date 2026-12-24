"""RÉPLIQUES de pages de bulletins OCPV, pour tester sans réseau.

Les valeurs ont été recopiées à la main depuis 3 vrais bulletins, puis redessinées en
PDF avec les mêmes pièges : cases vides grisées, en-têtes fusionnés, gras imprimé en
double, libellés sur deux lignes, nombre de régions variable.

    python -m tests.repliques demo_pdf      # 7 bulletins, dont 4 aux prix FICTIFS
"""
import sys
from pathlib import Path

from reportlab.lib.colors import black, lightgrey, white, yellow
from reportlab.pdfgen import canvas

from ingestion import extraire as ox

MMM = ["Prix|mini", "Prix|maxi", "Prix|moy"]
GD = ["Prix|Gros", "Prix|Det"]
R1 = ["AGNEBYE TIASSA|(Agboville)", "BELIER (Toumodi)", "DISTRICT D’ABIDJAN",
      "DISTRICT DE|YAMOUSSOUKRO", "FOLON (Minignan)", "GBÊKÊ (Bouaké)"]
R2 = ["GRANDS-PONTS|(Dabou)", "GÔH (Gagnoa)", "GONTOUGO|(Bondoukou)", "GUEMON (Duekoué)",
      "HAUT SASSANDRA|(Daloa)", "INDENIE DJUABLIN|(Abengourou)"]
R3 = ["KABADOUGOU|(Odienné)", "LA ME (Adzopé)", "MARAHOUÉ|(Bouaflé)", "MORONOU|(Bongouanou)",
      "NAWA (Meagui)", "N'ZI (Dimbokro)"]
R4 = ["PÔRÔ (Korhogo)", "SAN-PEDRO (San-|Pedro)", "SUD COMOE|(Aboisso)",
      "TCHÔLÔGÔ|(Ouangolodougou)", "TONKPI (Man)", "WORODOUGOU|(Séguéla)"]

# "800" = même prix partout ; "500/800/650" = mini/maxi/moyen ; "-" = case vide
DEC26_P2 = """
#CEREALES
Haricot; 800; 600; 500/800/650; 650; 700; 800
Maïs grain; 500; 550; 400/550/480; 400; 130; 250
Mil; 600; 500; 500; 500; 600; 350/400/380
Riz importé de grande|consommation; 600; 500; 600/650/630; 500; -; 500
Riz local blanchi; 500; -; 700; 500; -; 600
Sorgho; -; -; 500/600/550; -; 500; 400
#FECULENTS
Banane plantain; 350/370/360; -; 210/420/310; 290/300/290; 440; 530/670/600
Igname assawa; 500; -; 400/800/600; 400; 380; 350
Igname bêtê-bêtê; -; 300; 300/400/350; -; -; 300
Igname klinglè; -; 400; 400/600/500; 400; -; 400
Igname kponan; 600; 600; 500/1000/750; 600; -; 800
Manioc doux; 390/480/430; 160; 200/610/410; 180; 270; -
Pomme de terre; 1000; 800; 600/700/650; 650; 1000; 600/700/650
#LEGUMES
Aubergine N'drowa; 500/560/530; 720; 520/950/730; 1250/1670/1460; 700; -
Aubergine violette; -; -; 500/600/550; 580/680/630; 500; 350/500/430
Carotte; 1300; 1300; 1000/1200/1100; 1300/1500/1400; 2000; 1000/1250/1130
Chou vert; 700; 700; 500/1000/750; 600; 870; 350/450/400
Gombo frais "baoulé"; -; -; 440/2060/1250; -; -; -
Gombo frais "dioula"; 500/600/550; 910; 650/1620/1130; 1350/1930/1640; -; 690/2130/1410
Oignon "violet de Galmi"; 1000; -; 700; 1200; 800; 800
Oignon Hollande; 1000; 700; 700/900/800; -; 800; 600/650/630
Piment frais  ordinaire; 500; 1520; 900/1430/1160; 2280/2780/2530; 320; 480/890/680
Tomate SODEFEL; 800; 800; 800/1200/1000; 700/900/800; 1500; 500
#OLEAGINEUX
Arachide décortiquée; 1400; 1000; 1000/1600/1300; 1000; 600; 800
Graine de palme ordinaire; 250/300/280; 390; 250/800/530; 420/430/420; 400; 390
"""
VIANDE = [
    (R1, """#PRODUITS ANIMAUX
Viande de bœuf avec os; 3200; 3000; 3500/4000/3750; 3000; 2000; 2800
Viande de bœuf sans  os; 3500; 3500; 4000/4500/4250; 3500; -; 3000"""),
    (R2, """#PRODUITS ANIMAUX
Viande de bœuf avec os; 3000; 3200; 2800; 3500; 3000; 3000
Viande de bœuf sans  os; 3300; 3400; 3000; 4000; -; 3500"""),
    (R3, """#PRODUITS ANIMAUX
Viande de bœuf avec os; 2500; 3200; 3000; 3000; 3200; 3000
Viande de bœuf sans  os; 3000; 4000; -; 3500; 3500; 3200"""),
    (R4, """#PRODUITS ANIMAUX
Viande de bœuf avec os; 2500; 3600; 3500; 2000; 3000; 2300
Viande de bœuf sans  os; 2800; 4100; 4000; -; 3500; 2800"""),
]
MARS25_REG = ["GONTOUGO|(Bondoukou)", "GUEMON (Duekoué)", "HAUT SASSANDRA|(Daloa)",
              "INDENIE DJUABLIN|(Abengourou-Agnibilekro)", "LA ME (Adzopé)"]
MARS25_P3 = """
#CEREALES
Haricot; 750; 600/650/630; 600/620/610; 750; 800
Maïs grain; 300; 580/600/590; 200/230/220; 200; 500
Mil; 500; 600/650/630; 500; 700; 500
Riz importé de grande consommation; 600; 500/530/520; 550; 550; 700
Riz local blanchi; -; 500; 600/650/630; 600; -
Sorgho; 400; 1100/1200/1150; -; 750; 800
#LEGUMES
Gombo frais "baoulé"; 1110/1600/1360; 1140/1250/1200; -; -; 1000
Gombo frais "dioula"; 1110/1670/1390; 630/690/660; 1000/1110/1060; 1430/2000/1720; -
"""
JANV24_REG = ["AGNEBYE TIASSA|(Agboville-|Tiassalé)", "BELIER|(Toumodi -|Tiebissou)",
              "DENGUELE|(Odienne-|Tièmè)", "DISTRICT|D’ABIDJAN", "DISTRICT DE|YAMOUSSOUKRO",
              "GBÊKÊ|(Bouaké)", "GÔH|(Gagnoa)", "GONTOUGO|(Bondoukou-|Tanda)"]
JANV24_P2 = """
#CEREALES
Mil; -; 380/500; 500/700; 440/570; 500/550; 400/500; -; 400/500
Riz local blanchi; 400/600; 600/700; 360/400; 460/590; 510/650; 600/650; 460/570; -
#FECULENTS
Igname kponan; -; -; */330; 530/650; 300/400; 600/650; -; 400/450
#FRUITS
Avocat ordinaire; 770/860; -; */660; 480/600; 580/610; 290/360; -; -
Orange; 330/390; -; -; 240/370; 250/320; 180/200; -; -
"""


def lire(donnees, regions, types):
    """Texte ci-dessus -> [(libellé, None ou [valeurs ou None])]"""
    rangs = []
    for l in donnees.strip().splitlines():
        if l.startswith("#"):
            rangs.append((l[1:], None))
            continue
        nom, *blocs = l.split("; ")
        assert len(blocs) == len(regions), l
        vals = []
        for b in blocs:
            v = [None] * len(types) if b == "-" else b.split("/")
            v = v * len(types) if len(v) == 1 else v
            assert len(v) == len(types), l
            vals += [None if x in (None, "*") else int(x) for x in v]
        rangs.append((nom, vals))
    return rangs


def boite(c, x, y, l, h, texte="", fond=None, taille=7, gras=False, word=False):
    """Cellule façon Word : fond + bordures en fins rectangles, y = haut.

    word=True imite les vrais bulletins (vu en décembre 2026) : chaque cellule a un fond
    plein, plus un fond intérieur en retrait de 5 pt par ligne de texte. Ces fonds sont des
    rectangles épais dont les bords ne sont PAS des bordures.
    """
    H = c._pagesize[1]
    morceaux = texte.split("|") if texte else []
    if fond or word:
        c.setFillColor(fond or white)
        c.rect(x, H - y - h, l, h, stroke=0, fill=1)
    if word:
        n = max(len(morceaux), 1)
        for i in range(n):
            c.rect(x + 5, H - y - (i + 1) * h / n, l - 10, h / n, stroke=0, fill=1)
    c.setFillColor(black)
    for bx, by, bl, bh in ((x, y, l, .5), (x, y + h, l, .5), (x, y, .5, h), (x + l, y, .5, h)):
        c.rect(bx, H - by - bh, bl, bh, stroke=0, fill=1)
    c.setFont("Helvetica", taille)
    for i, m in enumerate(morceaux):
        yy = H - y - h / 2 + (len(morceaux) / 2 - i - .8) * taille * 1.05
        for d in ((0, .3) if gras else (0,)):
            c.drawCentredString(x + l / 2 + d, yy, m)


def tableau(c, y, regions, types, rangs, word=False, nom_l=150):
    """nom_l : largeur de la colonne des noms ; elle varie d'un tableau à l'autre dans les
    vrais bulletins, d'où des traits verticaux décalés de quelques points sur une même page."""
    x0 = 60
    larg = (720 - nom_l) / (len(regions) * len(types))
    boite(c, x0, y, nom_l, 60, "SPECULATIONS", word=word)
    for i, r in enumerate(regions):
        x = x0 + nom_l + i * larg * len(types)
        boite(c, x, y, larg * len(types), 40, r, gras=True, word=word)
        for j, t in enumerate(types):
            boite(c, x + j * larg, y + 40, larg, 20, t, word=word)
    y += 60
    for nom, vals in rangs:
        h = 18 if "|" in nom else 12
        boite(c, x0, y, nom_l, h, nom, yellow if vals is None else None, gras=vals is None, word=word)
        for j in range(len(regions) * len(types)):
            v = vals[j] if vals else None
            fond = yellow if vals is None else lightgrey if v is None else None
            boite(c, x0 + nom_l + j * larg, y, larg, h, "" if v is None else str(v), fond, word=word)
        y += h
    return y


def creer(chemin, semaine, pages, types, word=False):
    """pages = [(section ou None, [(regions, donnees), ...])] ; rend les prix attendus."""
    c = canvas.Canvas(str(chemin), pagesize=(842, 595))
    boite(c, 120, 200, 600, 60, f"PRIX A LA CONSOMMATION SUIVIS SUR LES|MARCHES DE LA SEMAINE ALLANT {semaine}", taille=12)
    c.showPage()
    attendu = []
    for n, (section, tables) in enumerate(pages, 2):
        c.setFont("Helvetica", 11)
        if section:
            c.drawString(300, 565, f"1-  PRODUITS VIVRIERS D’ORIGINE {section}")
        y = 45
        for regions, donnees in tables:
            rangs = lire(donnees, regions, types)
            y = tableau(c, y, regions, types, rangs, word) + 14
            for nom, vals in rangs:
                for j, v in enumerate(vals or []):
                    if v is not None:
                        reg = ox.lire_region(regions[j // len(types)].replace("|", "\n"))[0]
                        attendu.append((ox.propre(nom.replace("|", "\n")), reg,
                                        ox.lire_type(types[j % len(types)].replace("|", " ")), v, n))
        c.setFont("Helvetica", 7)
        c.drawString(150, 15, f"COLLECTES AU COURS DE LA SEMAINE {semaine} SUR L'ENSEMBLE DES MARCHES   {n}")
        c.showPage()
    c.save()
    return sorted(attendu)


CAS = {
    "dec2026": ("DU 07 AU 13 DÉCEMBRE  2026",
                [("VEGETALE", [(R1, DEC26_P2)]), ("ANIMALE", VIANDE)], MMM),
    "mars2025_5_regions": ("DU 10 AU 16 MARS  2025", [("VEGETALE", [(MARS25_REG, MARS25_P3)])], MMM),
    "janv2024_gros_detail": ("S-03 DU 15 AU 21 JANVIER 2024",
                             [("VEGETALE", [(JANV24_REG, JANV24_P2)])], GD),
}


def varier(donnees, facteur, bond):
    """Prix fictifs pour les semaines de démonstration."""
    rangs = []
    for l in donnees.strip().splitlines():
        nom, *blocs = l.split("; ")
        f = facteur * (bond if nom == "Riz local blanchi" else 1)
        rangs.append("; ".join([nom] + ["/".join(
            x if x in "-*" else str(round(int(x) * f / 10) * 10) for x in b.split("/"))
            for b in blocs]))
    return "\n".join(rangs)


def demo(dossier):
    dossier = Path(dossier)
    dossier.mkdir(parents=True, exist_ok=True)
    for nom, cas in CAS.items():
        creer(dossier / f"{nom}.pdf", *cas)
    # Fictif : le riz local augmente nettement entre le 9 novembre et le 7 décembre
    for jour, fin, f, bond in ((9, 15, .97, .7), (16, 22, .98, .75), (23, 29, 1, .85), (30, 6, .99, .95)):
        semaine = f"DU {jour} NOVEMBRE AU {fin:02} {'DECEMBRE' if jour == 30 else 'NOVEMBRE'} 2026"
        pages = [("VEGETALE", [(R1, varier(DEC26_P2, f, bond))]),
                 ("ANIMALE", [(r, varier(d, f, 1)) for r, d in VIANDE])]
        creer(dossier / f"fictif_nov_{jour:02}.pdf", semaine, pages, MMM)


if __name__ == "__main__":
    demo(sys.argv[1] if len(sys.argv) > 1 else "demo_pdf")
