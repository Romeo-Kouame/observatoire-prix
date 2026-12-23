// Données de la page « Quoi de neuf » pour une semaine : tout est lu dans l'API, rien n'est
// recalculé ici sauf le classement en hausses et baisses nettes.
import { lireComparaison, lireProduits, lireSemaines, lireTendances, type Tendance } from "./api";
import {
  decaler,
  ECART_JOURS,
  estComparable,
  lireCalendrier,
  semaineParDefaut,
  voisines,
  type Calendrier,
} from "./semaines";

import { SEUIL_NATIONAL, type PointRegion, type ProduitRecherche, type Sens } from "./seuils";

export * from "./seuils";

export type Navigation = {
  calendrier: Calendrier;
  precedente: string | null;
  suivante: string | null;
};

export type SemaineComparee = {
  etat: "comparee";
  semaine: string;
  reference: string;
  nav: Navigation;
  /** Le dernier bulletin chargé n'est pas comparable : on l'explique en tête de page. */
  bandeau: { dernier: string; manquant: string } | null;
  tendances: Tendance[];
  comparables: Tendance[];
  nonComparables: Tendance[];
  hausses: Tendance[];
  baisses: Tendance[];
  alertesRegionales: number;
  vedette: { tendance: Tendance; sens: Sens };
  /** Régions comparables des produits mis en avant (vedette, hausses, baisses). */
  regions: Record<string, PointRegion[]>;
  produits: ProduitRecherche[];
};

export type SemaineNonComparee = {
  etat: "non-comparee";
  semaine: string;
  reference: string;
  /** Pas de bulletin cette semaine-là, ou pas de bulletin 4 semaines avant. */
  raison: "sans-bulletin" | "sans-reference" | "trop-peu-de-regions";
  nav: Navigation;
  derniere: string | null;
  produits: ProduitRecherche[];
};

export type PageSemaine = SemaineComparee | SemaineNonComparee | { etat: "vide" };

export function sensDe(v: number | null): Sens {
  if (v === null) return "neutre";
  if (v >= SEUIL_NATIONAL) return "hausse";
  if (v <= -SEUIL_NATIONAL) return "baisse";
  return "neutre";
}

async function lireProduitsRecherche(): Promise<ProduitRecherche[]> {
  const produits = await lireProduits();
  return produits
    .map((p) => ({ slug: p.slug, nom: p.produit, categorie: p.categorie }))
    .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
}

async function lireRegions(produit: string, semaine: string): Promise<PointRegion[]> {
  const lignes = await lireComparaison(produit, semaine);
  return lignes
    .filter((l) => l.comparable && l.variation_4_semaines_pct !== null)
    .map((l) => ({
      slug: l.region,
      nom: l.region_nom,
      variation: l.variation_4_semaines_pct as number,
      alerte: l.alerte,
    }))
    .sort((a, b) => a.variation - b.variation || a.nom.localeCompare(b.nom, "fr"));
}

/** Calendrier seul : sert aussi à generateStaticParams. */
export async function lireCalendrierSemaines() {
  return lireCalendrier(await lireSemaines());
}

/**
 * Prépare la page d'une semaine. Sans semaine demandée : la dernière semaine comparable.
 * Renvoie null si la semaine demandée n'existe pas dans le calendrier (page 404).
 */
export async function chargerSemaine(demandee?: string): Promise<PageSemaine | null> {
  const [calendrier, produits] = await Promise.all([lireCalendrierSemaines(), lireProduitsRecherche()]);
  const parDefaut = semaineParDefaut(calendrier);
  const semaine = demandee ?? parDefaut;

  if (semaine === null) return { etat: "vide" };
  if (!calendrier.connues.has(semaine)) return null;

  const reference = decaler(semaine, -ECART_JOURS);
  const nav = { calendrier, ...voisines(calendrier, semaine) };

  if (!estComparable(calendrier, semaine)) {
    return {
      etat: "non-comparee",
      semaine,
      reference,
      raison: calendrier.avecBulletin.has(semaine) ? "sans-reference" : "sans-bulletin",
      nav,
      derniere: parDefaut,
      produits,
    };
  }

  const tendances = await lireTendances(semaine);
  const comparables = tendances.filter((t) => t.variation_4_semaines_pct !== null);
  if (comparables.length === 0) {
    return { etat: "non-comparee", semaine, reference, raison: "trop-peu-de-regions", nav, derniere: parDefaut, produits };
  }

  // L'API trie déjà des plus fortes hausses aux plus fortes baisses.
  const v = (t: Tendance) => t.variation_4_semaines_pct as number;
  const hausses = comparables.filter((t) => t.alerte);
  const baisses = comparables.filter((t) => v(t) <= -SEUIL_NATIONAL).sort((a, b) => v(a) - v(b));

  // En vedette : la plus forte hausse nette, sinon la plus forte baisse nette, sinon le
  // plus grand mouvement sous le seuil.
  const plusGrandMouvement = [...comparables].sort((a, b) => Math.abs(v(b)) - Math.abs(v(a)))[0];
  const vedette = hausses[0] ?? baisses[0] ?? plusGrandMouvement;

  const aDetailler = [...new Set([vedette, ...hausses, ...baisses].map((t) => t.produit))];
  const listes = await Promise.all(aDetailler.map((p) => lireRegions(p, semaine)));
  const regions = Object.fromEntries(aDetailler.map((p, i) => [p, listes[i]]));

  const dernier = calendrier.dernierBulletin;
  const bandeau =
    demandee === undefined && dernier !== null && dernier !== semaine
      ? { dernier, manquant: decaler(dernier, -ECART_JOURS) }
      : null;

  return {
    etat: "comparee",
    semaine,
    reference,
    nav,
    bandeau,
    tendances,
    comparables,
    nonComparables: tendances.filter((t) => t.variation_4_semaines_pct === null),
    hausses,
    baisses,
    alertesRegionales: tendances.reduce((n, t) => n + t.nb_alertes_regionales, 0),
    vedette: { tendance: vedette, sens: sensDe(v(vedette)) },
    regions,
    produits,
  };
}
