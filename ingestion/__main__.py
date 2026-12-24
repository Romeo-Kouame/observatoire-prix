"""python -m ingestion telecharger | importer DOSSIER | rejouer [--erreurs] | etat"""
import argparse
import sys
from pathlib import Path

from .base import charger, connexion, urls_connues
from .portail import telecharger


def main():
    ap = argparse.ArgumentParser(prog="python -m ingestion")
    sp = ap.add_subparsers(dest="action", required=True)
    t = sp.add_parser("telecharger", help="récupère les nouveaux bulletins du portail")
    t.add_argument("--tout", action="store_true",
                   help="retélécharge tout, pour repérer un bulletin corrigé sous le même lien")
    i = sp.add_parser("importer", help="charge les PDF d'un dossier")
    i.add_argument("dossier", type=Path)
    r = sp.add_parser("rejouer", help="relit tous les PDF déjà en base (après un changement du code)")
    r.add_argument("--erreurs", action="store_true",
                   help="seulement les bulletins écartés : sans prix en base, rien n'est effacé")
    sp.add_parser("etat", help="liste les bulletins en base et leurs messages")
    args = ap.parse_args()

    conn = connexion()
    echecs = 0

    def traiter(contenu, nom, url=None):
        nonlocal echecs
        statut, n, messages = charger(conn, contenu, nom, url)
        echecs += statut == "erreur"
        print(f"{statut.upper():6} {nom} : {n} prix")
        for m in messages:
            print("      ", m)

    if args.action == "telecharger":
        if conn.execute("select 1 from brut.bulletins where nom_fichier like 'fictif%' limit 1").fetchone():
            sys.exit("Cette base contient la démonstration aux prix fictifs. Videz-la d'abord : "
                     "docker compose down -v, puis docker compose up -d --wait")
        for url, nom, contenu, erreur in telecharger(() if args.tout else urls_connues(conn)):
            if erreur:  # non enregistré : sera retenté à la prochaine exécution
                echecs += 1
                print(f"ECHEC  {nom} : {erreur}")
            else:
                traiter(contenu, nom, url)
    elif args.action == "importer":
        pdfs = sorted(args.dossier.glob("*.pdf"))
        if not pdfs:
            sys.exit(f"aucun PDF dans {args.dossier}")
        for f in pdfs:
            traiter(f.read_bytes(), f.name)
    elif args.action == "rejouer":
        shas = conn.execute("select sha256 from brut.bulletins where statut = 'erreur' or not %s "
                            "order by semaine_debut", (args.erreurs,)).fetchall()
        if not shas:
            print("Aucun bulletin à relire.")
        for (sha,) in shas:
            traiter(*conn.execute("select contenu, nom_fichier, url from brut.bulletins "
                                  "where sha256 = %s", (sha,)).fetchone())
    else:
        for debut, statut, nom, n, messages in conn.execute(
                """select b.semaine_debut, b.statut, b.nom_fichier, count(p.prix), b.messages
                   from brut.bulletins b left join brut.prix p using (sha256)
                   group by b.sha256 order by b.semaine_debut"""):
            print(f"{debut} {statut.upper():6} {n:5} prix  {nom}")
            for m in messages:
                print("           ", m)
    return 1 if echecs else 0


if __name__ == "__main__":
    sys.exit(main())
