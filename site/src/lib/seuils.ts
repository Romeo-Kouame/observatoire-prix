// Seuils et types partagés par le serveur et les composants du navigateur.
// Mêmes valeurs que dans dbt (dbt_project.yml : seuil_alerte_national_pct, seuil_alerte_pct,
// min_regions_tendance). S'ils changent là-bas, ils changent ici.
export const SEUIL_NATIONAL = 15;
export const SEUIL_REGIONAL = 25;
export const MIN_REGIONS = 5;

export type Sens = "hausse" | "baisse" | "neutre";

/** Une région comparable : elle entre dans la médiane nationale. */
export type PointRegion = { slug: string; nom: string; variation: number; alerte: boolean };

export type ProduitRecherche = { slug: string; nom: string; categorie: string };
