// Mise en forme compacte des données d'un produit, pour les intégrer à sa page. Fonction pure :
// elle ne fait que réorganiser ce que l'API renvoie, sans rien calculer ni compléter.
import type { Prix, Produit, Tendance } from "./api";
import type { DonneesProduit, Format, PointRegional, SerieRegion } from "./donnees-produit";

const JOUR_MS = 86_400_000;
const enJours = (iso: string) => Math.round(Date.parse(`${iso}T00:00:00Z`) / JOUR_MS);

export function compacter(produit: Produit, historique: Tendance[], prix: Prix[]): DonneesProduit {
  // Semaines où le produit a au moins un prix, régional ou national. Une case vide de l'OCPV
  // (prix_suivi absent) ne crée pas de semaine : on n'invente pas de point.
  const formatParSemaine = new Map<string, Format>();
  for (const t of historique) formatParSemaine.set(t.semaine_debut, t.type_suivi);
  for (const p of prix) if (p.prix_suivi !== null) formatParSemaine.set(p.semaine_debut, p.type_suivi);
  const semaines = [...formatParSemaine.keys()].sort();
  const indice = new Map(semaines.map((s, i) => [s, i]));

  const parRegion = new Map<string, SerieRegion>();
  const chronologique = [...prix].sort((a, b) => a.semaine_debut.localeCompare(b.semaine_debut));
  for (const p of chronologique) {
    if (p.prix_suivi === null) continue;
    const serie = parRegion.get(p.region) ?? { slug: p.region, nom: p.region_nom, ville: null, points: [] };
    serie.points.push([indice.get(p.semaine_debut) as number, p.prix_suivi, p.suspect ? 1 : 0] as PointRegional);
    if (p.ville) serie.ville = p.ville; // la ville du relevé le plus récent
    parRegion.set(p.region, serie);
  }
  const regions = [...parRegion.values()].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));

  return {
    slug: produit.slug,
    nom: produit.produit,
    categorie: produit.categorie,
    semaines,
    jours: semaines.map(enJours),
    formats: semaines.map((s) => formatParSemaine.get(s) as Format),
    national: [...historique]
      .sort((a, b) => a.semaine_debut.localeCompare(b.semaine_debut))
      .map((t) => ({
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
