"""Faux portail local, avec la même structure de liens que le vrai."""
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer

import pytest

from ingestion import portail

F = "/sites/default/files/inline-files/"
HTML = f"""<nav><a href="/menu.pdf">hors contenu</a></nav><main>
<a href="{F}PRIX_A_07_12_AU_13_12_2026.pdf">dernier</a>
<details><a href="{F}PRIX_A_07_12_AU_13_12_2026.pdf">le même</a>
<a href="{F}PRIX%20A_30_11_AU_06_12_2026.pdf">x</a><a href="{F}page_erreur.pdf">x</a>
<a href="{F}absent.pdf">x</a><a href="/#print">x</a>
<a href="https://ailleurs.example/x.pdf">x</a></details></main>"""


@pytest.fixture
def site():
    vus = []

    class H(BaseHTTPRequestHandler):
        def do_GET(self):
            vus.append(self.path)
            corps = {"/info-prix.html": HTML, "/vide.html": "<main></main>",
                     F + "page_erreur.pdf": "<html>maintenance</html>"}.get(
                self.path, "%PDF-1.7 " + self.path)
            self.send_response(404 if "absent" in self.path else 200)
            self.end_headers()
            self.wfile.write(corps.encode())

        def log_message(self, *a):
            pass

    s = HTTPServer(("127.0.0.1", 0), H)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{s.server_port}", vus
    s.shutdown()


def test_telecharge_seulement_les_nouveaux(site):
    base, vus = site
    connue = f"{base}{F}PRIX_A_07_12_AU_13_12_2026.pdf"
    r = {nom: (contenu, err) for _, nom, contenu, err in
         portail.telecharger({connue}, page=base + "/info-prix.html", pause=0)}
    assert set(r) == {"PRIX A_30_11_AU_06_12_2026.pdf", "page_erreur.pdf", "absent.pdf"}
    assert r["PRIX A_30_11_AU_06_12_2026.pdf"][0].startswith(b"%PDF")
    assert "pas un PDF" in r["page_erreur.pdf"][1] and "404" in r["absent.pdf"][1]
    assert not any("07_12" in v or "menu" in v for v in vus)


def test_page_vide_est_une_erreur(site):
    with pytest.raises(RuntimeError, match="a-t-elle changé"):
        list(portail.telecharger(page=site[0] + "/vide.html", pause=0))
