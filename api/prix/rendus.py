import csv
import io

from rest_framework.renderers import BaseRenderer


class CSVRenderer(BaseRenderer):
    """Export CSV pour les tableurs. Le BOM UTF-8 en tête fait lire les accents
    correctement par Excel (Denguélé, Côte d'Ivoire)."""
    media_type = "text/csv"
    format = "csv"
    charset = "utf-8"

    def render(self, data, accepted_media_type=None, renderer_context=None):
        sortie = io.StringIO()
        ecrivain = csv.DictWriter(sortie, fieldnames=renderer_context["entetes"],
                                  lineterminator="\n")
        ecrivain.writeheader()
        for ligne in data:
            ecrivain.writerow({k: str(v).lower() if isinstance(v, bool) else v
                               for k, v in ligne.items()})
        return ("\ufeff" + sortie.getvalue()).encode(self.charset)
