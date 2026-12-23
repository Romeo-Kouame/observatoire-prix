// Données des pages produit, lues dans l'API (côté serveur seulement).
import { lireHistoriqueNational, lirePrixProduit, lireProduits, lireTendances } from "./api";
import { compacter } from "./compacter";
import type { DonneesProduit } from "./donnees-produit";
import { lireCalendrierSemaines } from "./accueil";
import { semaineParDefaut } from "./semaines";

/** Tout ce qu'il faut pour la page d'un produit, ou null s'il n'existe pas. */
export async function chargerProduit(slug: string): Promise<DonneesProduit | null> {
  const produit = (await lireProduits()).find((p) => p.slug === slug);
  if (!produit) return null;
  const [historique, prix] = await Promise.all([lireHistoriqueNational(slug), lirePrixProduit(slug)]);
  return compacter(produit, historique, prix);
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
