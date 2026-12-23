import type { MetadataRoute } from "next";
import { lireProduits } from "@/lib/api";
import { lireCalendrierSemaines } from "@/lib/accueil";
import { semaineParDefaut } from "@/lib/semaines";
import { SITE_URL } from "@/lib/site";

/**
 * Plan du site pour les moteurs de recherche : les pages fixes, chaque produit et chaque semaine
 * comparable. La semaine par défaut n'y est pas : son adresse canonique est l'accueil.
 * La date de mise à jour n'est donnée qu'aux pages qui changent avec chaque bulletin.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [calendrier, produits] = await Promise.all([lireCalendrierSemaines(), lireProduits()]);
  const defaut = semaineParDefaut(calendrier);
  const maj = calendrier.dernierBulletin ? new Date(`${calendrier.dernierBulletin}T00:00:00Z`) : undefined;
  const url = (chemin: string) => `${SITE_URL}${chemin}`;

  return [
    { url: url("/"), lastModified: maj, changeFrequency: "weekly", priority: 1 },
    { url: url("/produits"), lastModified: maj, changeFrequency: "weekly", priority: 0.8 },
    ...produits.map((p) => ({
      url: url(`/produits/${p.slug}`),
      lastModified: maj,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...calendrier.comparables
      .filter((s) => s !== defaut)
      .reverse()
      .map((s) => ({ url: url(`/semaines/${s}`), changeFrequency: "yearly" as const, priority: 0.3 })),
    { url: url("/methode"), changeFrequency: "monthly", priority: 0.5 },
    { url: url("/api"), changeFrequency: "monthly", priority: 0.4 },
    { url: url("/mentions-legales"), changeFrequency: "yearly", priority: 0.1 },
  ];
}
