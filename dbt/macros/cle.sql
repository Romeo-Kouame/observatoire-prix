{# Clé de comparaison : sans accent, sans casse, sans ponctuation #}
{% macro cle(colonne) -%}
trim(regexp_replace(translate(replace(lower({{ colonne }}), 'œ', 'oe'),
    'àâäéèêëîïôöùûüç', 'aaaeeeeiioouuuc'), '[^a-z0-9]+', ' ', 'g'))
{%- endmacro %}
