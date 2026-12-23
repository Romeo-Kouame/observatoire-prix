import type { NextConfig } from "next";

// Politique de sécurité du contenu : rien ne se charge hors du site (scripts, styles, polices,
// images, requêtes), le site ne s'affiche pas dans un cadre et les formulaires restent ici.
// Limite connue : les pages sont statiques, donc sans « nonce » par visite. Les scripts écrits
// dans la page (données de Next.js, choix du thème) passent par 'unsafe-inline' ; ce que la
// règle bloque toujours, ce sont les scripts venus d'un autre site.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

// En-têtes de sécurité envoyés avec chaque page. HTTPS est forcé par l'hébergeur.
const enTetesSecurite = [
  // En développement, Next.js a besoin d'eval pour le rechargement à chaud.
  ...(process.env.NODE_ENV === "production" ? [{ key: "Content-Security-Policy", value: csp }] : []),
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  // Caché aux moteurs de recherche tant que SITE_INDEXABLE n'est pas activé (voir lib/site.ts).
  // L'en-tête couvre aussi ce qui n'a pas de balise <meta> : images de partage, plan du site.
  ...(process.env.SITE_INDEXABLE === "1" ? [] : [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]),
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  cacheLife: {
    // Les bulletins changent une fois par semaine. On revérifie l'API chaque heure, en
    // arrière-plan ; si elle ne répond pas, la dernière version reste servie jusqu'à 30 jours.
    bulletin: { stale: 300, revalidate: 3600, expire: 30 * 24 * 3600 },
  },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: enTetesSecurite }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
