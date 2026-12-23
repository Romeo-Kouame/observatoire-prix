import type { MetadataRoute } from "next";
import { INDEXABLE, SITE_URL } from "@/lib/site";

// Le passage reste ouvert même quand le site est caché : un robot qui ne peut pas lire une page
// ne voit pas son « noindex » et peut garder l'adresse dans ses résultats. Caché, le site ne
// signale simplement pas son plan. Les aperçus de Vercel (hors production) sont déjà exclus de
// l'indexation par l'hébergeur, avec l'en-tête X-Robots-Tag.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    ...(INDEXABLE ? { sitemap: `${SITE_URL}/sitemap.xml` } : {}),
  };
}
