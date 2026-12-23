// Adresses et textes communs à tout le site.

/** Adresse publique de l'API Django (lue au moment du build). */
export const API_URL = (process.env.API_URL ?? "http://localhost:8000/api/v1").replace(/\/$/, "");

/** Adresse publique du site, pour les liens absolus (sitemap, adresses canoniques, partage). */
export const SITE_URL = (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Documentation interactive de l'API (Swagger, servie par drf-spectacular). */
export const API_DOCS_URL = `${API_URL}/docs/`;

export const PORTAIL_URL = "https://www.economie-ivoirienne.ci/info-prix.html";
export const CONDITIONS_URL = "https://www.economie-ivoirienne.ci/conditions-utilisation";
export const DEPOT_URL = "https://github.com/Romeo-Kouame/observatoire-prix";

export const NOM_SITE = "Observatoire des prix";
