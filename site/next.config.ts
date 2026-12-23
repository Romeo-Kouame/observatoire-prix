import type { NextConfig } from "next";

// En-têtes de sécurité envoyés avec chaque page. HTTPS est forcé par l'hébergeur.
const enTetesSecurite = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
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
