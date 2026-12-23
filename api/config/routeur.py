class Routeur:
    """Les données (tables dbt) dans PostgreSQL, tout le reste dans le SQLite local."""

    def _base(self, model):
        if model._meta.app_label == "prix" or not model._meta.managed:
            return "donnees"
        return "default"

    def db_for_read(self, model, **_):
        return self._base(model)

    def db_for_write(self, model, **_):
        return self._base(model)

    def allow_relation(self, a, b, **_):
        return self._base(a) == self._base(b)

    def allow_migrate(self, db, app_label, model_name=None, **_):
        # Jamais de migration dans PostgreSQL : dbt en est le seul propriétaire.
        return db == "default"
