// Lecture de l'API Django. Chaque réponse est gardée en cache (profil « bulletin » de
// next.config.ts) : les pages restent statiques et l'API n'est appelée qu'une fois par heure
// au plus, en arrière-plan. Les erreurs ne sont jamais mises en cache.
import { cacheLife } from "next/cache";
import { API_URL } from "./site";

export type Semaine = {
  semaine_debut: string;
  semaine_fin: string;
  annee: number;
  numero_semaine: number;
  bulletin_disponible: boolean;
  url: string | null;
};

export type Produit = { slug: string; produit: string; categorie: string; section: string };

/** Vue nationale d'un produit pour une semaine (modèle dbt tendances_nationales). */
export type Tendance = {
  semaine_debut: string;
  produit: string;
  produit_nom: string;
  categorie: string;
  type_suivi: "detail" | "moyen";
  nb_regions: number;
  prix_median: number;
  prix_min_regions: number;
  prix_max_regions: number;
  nb_regions_comparables: number;
  /** Médiane des variations régionales ; vide sous 5 régions comparables. */
  variation_4_semaines_pct: number | null;
  nb_alertes_regionales: number;
  /** Hausse nationale de +15 % ou plus. */
  alerte: boolean;
};

/** Un produit dans une région, une semaine (modèle dbt indicateurs_hebdo). */
export type Indicateur = {
  semaine_debut: string;
  produit: string;
  produit_nom: string;
  region: string;
  region_nom: string;
  type_suivi: "detail" | "moyen";
  prix_suivi: number;
  suspect: boolean;
  prix_4_semaines_avant: number | null;
  variation_4_semaines_pct: number | null;
  /** Les deux prix existent et aucun n'est suspect : la région compte dans la tendance. */
  comparable: boolean;
  alerte: boolean;
};

/** Un prix publié, pour un produit, une région et une semaine (modèle dbt fct_prix). */
export type Prix = {
  semaine_debut: string;
  produit: string;
  region: string;
  region_nom: string;
  ville: string | null;
  type_suivi: "detail" | "moyen";
  prix_suivi: number | null;
  suspect: boolean;
  verification: string | null;
};

type Enveloppe<T> = { resultats: T[]; total?: number };

/** Délai large : un hébergement gratuit peut mettre près d'une minute à se réveiller. */
const DELAI_MS = 60_000;

async function lire<T>(chemin: string): Promise<T> {
  "use cache";
  cacheLife("bulletin");
  const reponse = await fetch(`${API_URL}${chemin}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(DELAI_MS),
  });
  if (!reponse.ok) {
    throw new Error(`L'API a répondu ${reponse.status} pour ${chemin}`);
  }
  return (await reponse.json()) as T;
}

/** Toutes les semaines, de la plus récente à la plus ancienne, y compris sans bulletin. */
export async function lireSemaines() {
  return (await lire<Enveloppe<Semaine>>("/semaines/?taille=500")).resultats;
}

export async function lireProduits() {
  return (await lire<Enveloppe<Produit>>("/produits/?taille=500")).resultats;
}

/** Tous les produits d'une semaine, des plus fortes hausses aux plus fortes baisses. */
export async function lireTendances(semaine: string) {
  return (await lire<Enveloppe<Tendance>>(`/tendances/?semaine=${semaine}`)).resultats;
}

/** Toutes les régions pour un produit et une semaine. */
export async function lireComparaison(produit: string, semaine: string) {
  const chemin = `/comparaison/?produit=${encodeURIComponent(produit)}&semaine=${semaine}`;
  return (await lire<Enveloppe<Indicateur>>(chemin)).resultats;
}

/** Historique national d'un produit, semaine par semaine. */
export async function lireHistoriqueNational(produit: string) {
  return (await lire<Enveloppe<Tendance>>(`/tendances/?produit=${encodeURIComponent(produit)}`)).resultats;
}

/** Tous les prix régionaux d'un produit (≈ 2 000 lignes), page après page si besoin. */
export async function lirePrixProduit(produit: string) {
  const TAILLE = 5000;
  const chemin = (page: number) => `/prix/?produit=${encodeURIComponent(produit)}&taille=${TAILLE}&page=${page}`;
  const premiere = await lire<Enveloppe<Prix>>(chemin(1));
  const pages = Math.ceil((premiere.total ?? 0) / TAILLE);
  const suite = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => lire<Enveloppe<Prix>>(chemin(i + 2))));
  return [premiere, ...suite].flatMap((p) => p.resultats);
}
