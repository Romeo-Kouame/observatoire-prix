// Données d'une page produit, sous une forme compacte : elles sont envoyées au navigateur pour
// les graphiques interactifs (≈ 30 Ko au lieu des 700 Ko de l'API). Types seuls, sans code
// serveur : ce fichier peut être importé par les composants du navigateur.

export type Format = "detail" | "moyen";

/** Une semaine de la vue nationale (médiane des régions, prix douteux exclus). */
export type PointNational = {
  /** Indice dans DonneesProduit.semaines. */
  i: number;
  prix: number;
  min: number;
  max: number;
  regions: number;
  variation: number | null;
  comparables: number;
};

/** [indice de semaine, prix, 1 si douteux] */
export type PointRegional = [number, number, 0 | 1];

export type SerieRegion = {
  slug: string;
  nom: string;
  /** Ville du dernier relevé. */
  ville: string | null;
  points: PointRegional[];
};

export type DonneesProduit = {
  slug: string;
  nom: string;
  categorie: string;
  /** Semaines où le produit a au moins un prix, de la plus ancienne à la plus récente. */
  semaines: string[];
  /** Jours depuis le 1er janvier 1970, pour placer chaque semaine sur l'axe du temps. */
  jours: number[];
  formats: Format[];
  national: PointNational[];
  regions: SerieRegion[];
};

export const LIBELLE_FORMAT: Record<Format, string> = {
  detail: "Prix de détail",
  moyen: "Prix moyen",
};

/** Nombre maximal de régions superposées à la courbe nationale. */
export const MAX_REGIONS = 3;
