// Données des pages produit, lues dans l'API (côté serveur seulement).
import { lireHistoriqueNational, lirePrixProduit, lireProduits, lireTendances } from "./api";
import type { DonneesProduit, Format, PointRegional, SerieRegion } from "./donnees-produit";
import { lireCalendrierSemaines } from "./accueil";
import { semaineParDefaut } from "./semaines";

const JOUR_MS = 86_400_000;
const enJours = (iso: string) => Math.round(Date.parse(`${iso}T00:00:00Z`) / JOUR_MS);

/** Tout ce qu'il faut pour la page d'un produit, ou null s'il n'existe pas. */
export async function chargerProduit(slug: string): Promise<DonneesProduit | null> {
  const produits = await lireProduits();
  const produit = produits.find((p) => p.slug === slug);
  if (!produit) return null;

  const [historique, prix] = await Promise.all([lireHistoriqueNational(slug), lirePrixProduit(slug)]);

  // Semaines où le produit a au moins un prix, régional ou national.
  const formatParSemaine = new Map<string, Format>();
  for (const t of historique) formatParSemaine.set(t.semaine_debut, t.type_suivi);
  for (const p of prix) if (p.prix_suivi !== null) formatParSemaine.set(p.semaine_debut, p.type_suivi);
  const semaines = [...formatParSemaine.keys()].sort();
  const indice = new Map(semaines.map((s, i) => [s, i]));

  const parRegion = new Map<string, SerieRegion>();
  for (const p of prix) {
    if (p.prix_suivi === null) continue;
    const serie = parRegion.get(p.region) ?? { slug: p.region, nom: p.region_nom, ville: null, points: [] };
    serie.points.push([indice.get(p.semaine_debut) as number, p.prix_suivi, p.suspect ? 1 : 0] as PointRegional);
    if (p.ville) serie.ville = p.ville; // les lignes arrivent dans l'ordre des semaines
    parRegion.set(p.region, serie);
  }
  const regions = [...parRegion.values()]
    .map((r) => ({ ...r, points: r.points.sort((a, b) => a[0] - b[0]) }))
    .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));

  return {
    slug,
    nom: produit.produit,
    categorie: produit.categorie,
    semaines,
    jours: semaines.map(enJours),
    formats: semaines.map((s) => formatParSemaine.get(s) as Format),
    national: historique.map((t) => ({
      i: indice.get(t.semaine_debut) as number,
      prix: t.prix_median,
      min: t.prix_min_regions,
      max: t.prix_max_regions,
      regions: t.nb_regions,
      variation: t.variation_4_semaines_pct,
      comparables: t.nb_regions_comparables,
    })),
    regions,
  };
}

/**
 * Pages produit construites au build : les hausses nettes de la semaine par défaut, celles
 * que l'accueil met en avant. Les autres se construisent à leur première visite.
 */
export async function produitsAConstruire() {
  const calendrier = await lireCalendrierSemaines();
  const semaine = semaineParDefaut(calendrier);
  const enHausse = semaine ? (await lireTendances(semaine)).filter((t) => t.alerte).map((t) => t.produit) : [];
  if (enHausse.length) return enHausse;
  const produits = await lireProduits();
  return produits.length ? [produits[0].slug] : ["aucun"];
}

export type ResumeProduit = {
  slug: string;
  nom: string;
  categorie: string;
  prix: number | null;
  variation: number | null;
};

/** Liste des produits par catégorie, avec le prix et la variation de la semaine par défaut. */
export async function chargerListeProduits() {
  const [produits, calendrier] = await Promise.all([lireProduits(), lireCalendrierSemaines()]);
  const semaine = semaineParDefaut(calendrier);
  const tendances = semaine ? await lireTendances(semaine) : [];
  const parProduit = new Map(tendances.map((t) => [t.produit, t]));
  const liste: ResumeProduit[] = produits
    .map((p) => ({
      slug: p.slug,
      nom: p.produit,
      categorie: p.categorie,
      prix: parProduit.get(p.slug)?.prix_median ?? null,
      variation: parProduit.get(p.slug)?.variation_4_semaines_pct ?? null,
    }))
    .sort((a, b) => a.categorie.localeCompare(b.categorie, "fr") || a.nom.localeCompare(b.nom, "fr"));
  return { semaine, liste };
}
