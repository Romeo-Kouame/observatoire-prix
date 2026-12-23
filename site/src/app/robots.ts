import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Tout le site est public. Les aperçus de Vercel (hors production) sont déjà exclus de
// l'indexation par l'hébergeur, avec l'en-tête X-Robots-Tag.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
