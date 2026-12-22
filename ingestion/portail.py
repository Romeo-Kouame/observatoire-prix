"""Récupère les bulletins publiés sur le portail de l'économie ivoirienne."""
import time
from urllib.parse import unquote, urljoin, urlparse

import requests
from bs4 import BeautifulSoup
from requests.adapters import HTTPAdapter
from urllib3.util import Retry

PAGE = "https://www.economie-ivoirienne.ci/info-prix.html"
PAUSE = 2  # secondes entre deux fichiers, pour ménager le site


def session():
    s = requests.Session()
    s.headers["User-Agent"] = "observatoire-prix/1.0 (projet etudiant non commercial)"
    s.mount("https://", HTTPAdapter(max_retries=Retry(
        total=3, backoff_factor=2, status_forcelist=(429, 500, 502, 503, 504))))
    return s


def trouver_liens(html, page=PAGE):
    """Liens PDF du contenu principal, sans doublon, dans l'ordre de la page."""
    soupe = BeautifulSoup(html, "html.parser")
    liens = {}
    for a in (soupe.find("main") or soupe).find_all("a", href=True):
        url = urljoin(page, a["href"])
        u = urlparse(url)
        if u.path.lower().endswith(".pdf") and u.netloc == urlparse(page).netloc:
            liens[url] = unquote(u.path.rsplit("/", 1)[-1])
    return liens


def telecharger(connues=(), page=PAGE, pause=PAUSE, http=None):
    """Génère (url, nom, contenu ou None, erreur ou None) pour chaque bulletin nouveau."""
    http = http or session()
    reponse = http.get(page, timeout=60)
    reponse.raise_for_status()
    liens = trouver_liens(reponse.text, page)
    if not liens:
        raise RuntimeError(f"aucun bulletin trouvé sur {page} : la page a-t-elle changé ?")
    nouveaux = {u: n for u, n in liens.items() if u not in connues}
    print(f"{len(liens)} bulletins sur le portail, {len(nouveaux)} à récupérer")
    for url, nom in nouveaux.items():
        time.sleep(pause)
        try:
            r = http.get(url, timeout=120)
            r.raise_for_status()
            if not r.content.startswith(b"%PDF"):
                raise ValueError("le fichier reçu n'est pas un PDF")
            yield url, nom, r.content, None
        except (requests.RequestException, ValueError) as e:
            yield url, nom, None, str(e)
