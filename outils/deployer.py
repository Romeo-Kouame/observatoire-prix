"""Mise en ligne : base Neon, API et site sur Vercel, secrets des workflows GitHub.

Les accès viennent de .env.deploiement, à la racine du dépôt et hors de Git (règle 7). Le
script les passe aux outils par leur entrée standard ou leur environnement : aucun mot de passe
sur une ligne de commande ni à l'écran.

    python outils/deployer.py preparer     # crée les mots de passe qui manquent
    python outils/deployer.py neon         # copie brut, rôle api_lecture, dbt build, comptages
    python outils/deployer.py verifier     # compare les comptages de la base locale et de Neon
    python outils/deployer.py rejouer-neon # relit sur Neon les bulletins écartés, dbt build, comptages
    python outils/deployer.py tester-api   # tests de l'API contre Neon (pooler, api_lecture)
    python outils/deployer.py vercel-api   # variables du projet Vercel lié dans api/
    python outils/deployer.py vercel-site  # variables du projet Vercel lié dans site/
    python outils/deployer.py github       # secrets des workflows hebdomadaire et surveillance

Contenu de .env.deploiement :
    NEON_URL=postgresql://...      adresse directe (sans -pooler), copiée depuis Neon
    API_PGPASSWORD, DJANGO_SECRET_KEY   créés par « preparer »
    API_PROD=https://...           adresse de l'API en ligne, une fois le projet créé
    SITE_PROD=https://...          adresse du site en ligne
"""
import argparse
import os
import secrets
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.parse import unquote, urlsplit

import psycopg
from psycopg import sql

RACINE = Path(__file__).resolve().parents[1]
FICHIER = RACINE / ".env.deploiement"
PG_BIN = Path(os.environ.get("PG_BIN", r"C:\Program Files\PostgreSQL\18\bin"))
VENV = RACINE / ".venv" / ("Scripts" if os.name == "nt" else "bin")
VERCEL = "vercel@69.8.0"
# Connexion Vercel : celle du poste par défaut. VERCEL_COMPTE=<dossier> en choisit une autre
# (vercel login --global-config <dossier>), par exemple pour un compte dédié.
COMPTE_VERCEL = os.environ.get("VERCEL_COMPTE")
DEPOT = "Romeo-Kouame/observatoire-prix"

# La base locale, celle du README (le port change d'un poste à l'autre : PGPORT).
LOCAL = {"PGHOST": "localhost", "PGPORT": os.environ.get("PGPORT", "5433"), "PGUSER": "obs",
         "PGPASSWORD": "obs", "PGDATABASE": "obs", "PGSSLMODE": "prefer"}

# Comptées des deux côtés après la copie : brut doit être identique, et dbt doit en tirer les
# mêmes tables qu'en local.
TABLES = ["brut.bulletins", "brut.prix", "analytique.fct_prix", "analytique.indicateurs_hebdo",
          "analytique.tendances_nationales", "analytique.etat_bulletins"]


def lire():
    if not FICHIER.exists():
        sys.exit(f"{FICHIER.name} introuvable à la racine du dépôt : crée-le avec NEON_URL=...")
    valeurs = {}
    # utf-8-sig : le Bloc-notes et PowerShell ajoutent parfois une marque en tête de fichier.
    for ligne in FICHIER.read_text(encoding="utf-8-sig").splitlines():
        ligne = ligne.strip()
        if ligne and not ligne.startswith("#") and "=" in ligne:
            cle, _, valeur = ligne.partition("=")
            valeurs[cle.strip()] = valeur.strip().strip("\"'")
    return valeurs


def exiger(v, *cles):
    manque = [c for c in cles if not v.get(c)]
    if manque:
        sys.exit(f"Manque dans {FICHIER.name} : {', '.join(manque)}")


def neon(v, pooler=False):
    """Accès à Neon sous forme de variables PG*. L'ingestion, pg_restore et dbt passent par
    l'adresse directe ; l'API par le pooler (même nom d'hôte, suivi de -pooler)."""
    exiger(v, "NEON_URL")
    u = urlsplit(v["NEON_URL"])
    if u.scheme not in ("postgresql", "postgres") or not (u.hostname and u.username and u.password):
        sys.exit("NEON_URL doit avoir la forme postgresql://utilisateur:motdepasse@hote/base")
    point, _, reste = u.hostname.partition(".")
    point = point.removesuffix("-pooler")
    return {"PGHOST": f"{point}-pooler.{reste}" if pooler else f"{point}.{reste}",
            "PGPORT": str(u.port or 5432), "PGUSER": unquote(u.username),
            "PGPASSWORD": unquote(u.password), "PGDATABASE": u.path.lstrip("/") or "neondb",
            "PGSSLMODE": "require"}


def environnement(acces):
    env = {k: v for k, v in os.environ.items() if not k.startswith("PG")}
    return env | acces | {"PGCLIENTENCODING": "UTF8"}


def connecter(acces):
    return psycopg.connect(host=acces["PGHOST"], port=acces["PGPORT"], user=acces["PGUSER"],
                           password=acces["PGPASSWORD"], dbname=acces["PGDATABASE"],
                           sslmode=acces["PGSSLMODE"], connect_timeout=15, autocommit=True)


def lancer(commande, env=None, entree=None, cwd=RACINE):
    """Lance un outil ; en cas d'échec, on s'arrête. La sortie n'est jamais capturée pour être
    réaffichée : aucun de ces outils n'écrit de mot de passe."""
    r = subprocess.run([str(c) for c in commande], env=env, input=entree, text=True, cwd=cwd,
                       check=False)  # code de retour vérifié juste en dessous
    if r.returncode:
        sys.exit(f"Échec ({r.returncode}) : {Path(str(commande[0])).name} {commande[1]}")


def compter(acces):
    with connecter(acces) as conn:
        return {t: conn.execute(f"select count(*) from {t}").fetchone()[0] for t in TABLES}


# --- commandes -----------------------------------------------------------------------------

def preparer(v):
    neon(v)
    ajouts = [f"{cle}={secrets.token_urlsafe(taille)}"
              for cle, taille in (("API_PGPASSWORD", 32), ("DJANGO_SECRET_KEY", 50))
              if not v.get(cle)]
    if ajouts:
        texte = FICHIER.read_text(encoding="utf-8-sig")
        separateur = "" if texte.endswith("\n") or not texte else "\n"
        FICHIER.write_text(texte + separateur + "\n".join(ajouts) + "\n", encoding="utf-8")
    print("Créés :", ", ".join(a.split("=")[0] for a in ajouts) or "rien, tout existe déjà")


def copier_vers_neon(v):
    exiger(v, "API_PGPASSWORD")
    distant = neon(v)
    with connecter(distant) as conn:
        version = conn.info.server_version // 10000
        if conn.execute("select to_regnamespace('brut')").fetchone()[0]:
            # Règle 1 : on ne remplace jamais un schéma brut qui a peut-être déjà reçu des
            # bulletins du workflow hebdomadaire.
            sys.exit("Le schéma brut existe déjà sur Neon : rien n'est copié.")
    print(f"Neon : PostgreSQL {version}, schéma brut absent. Copie depuis la base locale.")

    with tempfile.TemporaryDirectory() as dossier:
        sauvegarde = Path(dossier) / "brut.dump"
        lancer([PG_BIN / "pg_dump", "--format=custom", "--schema=brut", "--no-owner",
                "--no-privileges", f"--file={sauvegarde}", f"--dbname={LOCAL['PGDATABASE']}"],
               env=environnement(LOCAL))
        print(f"Sauvegarde locale : {sauvegarde.stat().st_size / 1e6:.0f} Mo")
        # Une seule transaction : une copie interrompue ne laisse rien à moitié.
        lancer([PG_BIN / "pg_restore", "--no-owner", "--no-privileges", "--exit-on-error",
                "--single-transaction", f"--dbname={distant['PGDATABASE']}", sauvegarde],
               env=environnement(distant))

    with connecter(distant) as conn:
        existe = conn.execute("select 1 from pg_roles where rolname = 'api_lecture'").fetchone()
        mot = sql.Literal(v["API_PGPASSWORD"])
        ordre = "alter role api_lecture login password {}" if existe else \
            "create role api_lecture login password {}"
        conn.execute(sql.SQL(ordre).format(mot))
    print("Rôle api_lecture :", "mot de passe remplacé" if existe else "créé")

    lancer([VENV / "dbt", "build", "--project-dir", "dbt", "--profiles-dir", "dbt"],
           env=environnement(distant))
    verifier(v)


def verifier(v):
    distant = neon(v)
    local, enligne = compter(LOCAL), compter(distant)
    largeur = max(map(len, TABLES))
    print(f"\n{'table':<{largeur}}  {'local':>8}  {'Neon':>8}")
    for t in TABLES:
        print(f"{t:<{largeur}}  {local[t]:>8}  {enligne[t]:>8}  {'ok' if local[t] == enligne[t] else 'DIFFÉRENT'}")
    with connecter(distant) as conn:
        brut, analytique = conn.execute(
            "select has_schema_privilege('api_lecture', 'brut', 'usage'),"
            " has_table_privilege('api_lecture', 'analytique.fct_prix', 'select')").fetchone()
    print(f"api_lecture : lit analytique = {analytique}, entre dans brut = {brut}")
    if local != enligne or brut or not analytique:
        sys.exit("Vérification en échec.")


def rejouer_neon(v):
    """Relit sur Neon les bulletins écartés, après une correction du code de lecture.

    Seuls ceux en erreur sont relus : ils n'ont aucun prix en base, donc rien n'est effacé dans
    brut (règle 1). Les autres ont été rejoués en local avec le même code et redonnent les
    mêmes prix : les réécrire sur Neon coûterait du calcul pour rien. La comparaison finale
    vérifie que Neon et la base locale sont redevenues identiques.
    """
    distant = neon(v)
    with connecter(distant) as conn:
        ecartes = conn.execute("select semaine_debut, nom_fichier from brut.bulletins "
                               "where statut = 'erreur' order by semaine_debut").fetchall()
    print(f"Neon : {len(ecartes)} bulletin(s) en erreur")
    for semaine, nom in ecartes:
        print(f"  {semaine} {nom}")
    if not ecartes:
        sys.exit("Rien à relire.")
    # Le rejeu rend un code d'échec si un bulletin reste en erreur : on s'arrête avant dbt.
    lancer([VENV / "python", "-m", "ingestion", "rejouer", "--erreurs"], env=environnement(distant))
    lancer([VENV / "dbt", "build", "--project-dir", "dbt", "--profiles-dir", "dbt"],
           env=environnement(distant))
    verifier(v)


def tester_api(v):
    exiger(v, "API_PGPASSWORD")
    pooler = neon(v, pooler=True)
    env = environnement({"PGHOST": pooler["PGHOST"], "PGPORT": pooler["PGPORT"],
                         "PGDATABASE": pooler["PGDATABASE"], "PGSSLMODE": "require"})
    env |= {"API_PGUSER": "api_lecture", "API_PGPASSWORD": v["API_PGPASSWORD"]}
    lancer([VENV / "python", "-m", "pytest", "api/prix", "-q"], env=env)


def vercel_env(dossier, variables):
    """Variables de production d'un projet Vercel déjà lié (dossier/.vercel)."""
    if not (RACINE / dossier / ".vercel" / "project.json").exists():
        sys.exit(f"{dossier}/ n'est lié à aucun projet Vercel : lance d'abord « vercel link ».")
    npx = shutil.which("npx") or sys.exit("npx introuvable")
    compte = ["--global-config", COMPTE_VERCEL] if COMPTE_VERCEL else []
    for nom, (valeur, secret) in variables.items():
        print(f"{dossier} : {nom}{' (secret)' if secret else ''}")
        lancer([npx, "--yes", VERCEL, *compte, "env", "add", nom, "--environment", "production",
                "--force", "--yes", "--sensitive" if secret else "--no-sensitive"],
               entree=valeur, cwd=RACINE / dossier)


def vercel_api(v):
    exiger(v, "API_PGPASSWORD", "DJANGO_SECRET_KEY")
    pooler = neon(v, pooler=True)
    variables = {
        "DJANGO_SECRET_KEY": (v["DJANGO_SECRET_KEY"], True),
        "PGHOST": (pooler["PGHOST"], False),
        "PGPORT": ("5432", False),
        "PGDATABASE": (pooler["PGDATABASE"], False),
        "PGSSLMODE": ("require", False),
        "API_PGUSER": ("api_lecture", False),
        "API_PGPASSWORD": (v["API_PGPASSWORD"], True),
        "API_PROXIES": ("1", False),
        # Le build du site appelle l'API depuis une seule adresse, plusieurs centaines de fois.
        "API_LIMITE": (v.get("API_LIMITE", "600/min"), False),
    }
    if v.get("SITE_PROD"):
        variables["API_ORIGINES"] = (v["SITE_PROD"].rstrip("/"), False)
    vercel_env("api", variables)


def vercel_site(v):
    exiger(v, "API_PROD")
    vercel_env("site", {"API_URL": (v["API_PROD"].rstrip("/") + "/api/v1", False)})


def github(v):
    direct = neon(v)
    gh = shutil.which("gh") or sys.exit("gh introuvable")
    secrets_gh = {"PGHOST": direct["PGHOST"], "PGUSER": direct["PGUSER"],
                  "PGPASSWORD": direct["PGPASSWORD"], "PGDATABASE": direct["PGDATABASE"]}
    # Adresses en secrets elles aussi : les journaux d'un dépôt public sont lisibles par tous,
    # et GitHub y masque la valeur des secrets. Elles s'ajoutent une fois les projets en ligne.
    for nom, cle in (("SURVEILLANCE_API_URL", "API_PROD"), ("SURVEILLANCE_SITE_URL", "SITE_PROD")):
        if v.get(cle):
            secrets_gh[nom] = v[cle].rstrip("/")
    for nom, valeur in secrets_gh.items():
        print("secret GitHub :", nom)
        lancer([gh, "secret", "set", nom, "--repo", DEPOT], entree=valeur)


COMMANDES = {"preparer": preparer, "neon": copier_vers_neon, "verifier": verifier,
             "rejouer-neon": rejouer_neon, "tester-api": tester_api, "vercel-api": vercel_api, "vercel-site": vercel_site,
             "github": github}

if __name__ == "__main__":
    for flux in (sys.stdout, sys.stderr):
        flux.reconfigure(encoding="utf-8")  # accents lisibles dans tous les terminaux
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("commande", choices=COMMANDES)
    COMMANDES[p.parse_args().commande](lire())
