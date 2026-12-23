from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response

SOURCE = ("OCPV, bulletins hebdomadaires des prix publiés sur "
          "https://www.economie-ivoirienne.ci/info-prix.html")
AVERTISSEMENT = ("Prix en FCFA par kg, tels que publiés. Les prix douteux sont marqués "
                 "« suspect », jamais corrigés. Les variations et les alertes sont nos "
                 "calculs, pas des chiffres officiels.")


def enveloppe(resultats, **autres):
    """Même forme pour toutes les réponses : la source et l'avertissement voyagent avec
    les données, y compris quand quelqu'un les copie ailleurs."""
    return {**autres, "source": SOURCE, "avertissement": AVERTISSEMENT, "resultats": resultats}


class Pagination(PageNumberPagination):
    page_size_query_param = "taille"
    max_page_size = 5000

    def get_paginated_response(self, data):
        return Response(enveloppe(
            data,
            total=self.page.paginator.count,
            suivant=self.get_next_link(),
            precedent=self.get_previous_link(),
        ))

    def get_paginated_response_schema(self, schema):
        return {
            "type": "object",
            "required": ["total", "resultats"],
            "properties": {
                "total": {"type": "integer"},
                "suivant": {"type": "string", "format": "uri", "nullable": True},
                "precedent": {"type": "string", "format": "uri", "nullable": True},
                "source": {"type": "string"},
                "avertissement": {"type": "string"},
                "resultats": schema,
            },
        }
