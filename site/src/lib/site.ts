// Adresses et textes communs à tout le site.

/** Adresse publique de l'API Django (lue au moment du build). */
export const API_URL = (process.env.API_URL ?? "http://localhost:8000/api/v1").replace(/\/$/, "");

/** Adresse publique du site, pour les liens absolus (sitemap, adresses canoniques, partage).
 * Sur Vercel, sans SITE_URL, on prend l'adresse de production fournie par l'hébergeur : elle
 * n'a pas à figurer dans le dépôt public. */
const PRODUCTION_VERCEL = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = (
  process.env.SITE_URL ?? (PRODUCTION_VERCEL ? `https://${PRODUCTION_VERCEL}` : "http://localhost:3000")
).replace(/\/$/, "");

/** Le site ne se laisse indexer par les moteurs de recherche qu'avec SITE_INDEXABLE=1. En
 * attendant l'accord de l'OCPV, il est en ligne mais caché (lu au build : changer la valeur
 * demande un nouveau déploiement). */
export const INDEXABLE = process.env.SITE_INDEXABLE === "1";

/** Documentation interactive de l'API (Swagger, servie par drf-spectacular). */
export const API_DOCS_URL = `${API_URL}/docs/`;

export const PORTAIL_URL = "https://www.economie-ivoirienne.ci/info-prix.html";
export const CONDITIONS_URL = "https://www.economie-ivoirienne.ci/conditions-utilisation";
export const DEPOT_URL = "https://github.com/Romeo-Kouame/observatoire-prix";

export const NOM_SITE = "Observatoire des prix";
