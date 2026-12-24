import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import { EnTete } from "@/components/EnTete";
import { PiedDePage } from "@/components/PiedDePage";
import { SuiviTitreEnVol } from "@/components/TitreEnVol";
import { INDEXABLE, SITE_URL } from "@/lib/site";
import "./globals.css";

// Polices téléchargées au build et servies par le site : aucun appel à Google chez le lecteur.
const titre = Bricolage_Grotesque({ subsets: ["latin"], axes: ["opsz"], variable: "--font-bricolage" });
const texte = Inter({ subsets: ["latin"], axes: ["opsz"], variable: "--font-inter" });

// Applique le thème choisi avant le premier affichage (pas de flash). Voir BoutonTheme.
const SCRIPT_THEME = `(function(){try{var t=localStorage.getItem("theme");if(t==="clair"||t==="sombre")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Observatoire des prix alimentaires en Côte d'Ivoire",
    template: "%s · Observatoire des prix",
  },
  description:
    "Les prix des marchés vivriers ivoiriens semaine après semaine : historique, comparaison entre régions et hausses signalées, d'après les bulletins de l'OCPV.",
  openGraph: { type: "website", locale: "fr_FR", siteName: "Observatoire des prix" },
  twitter: { card: "summary_large_image" },
  // Caché aux moteurs tant que SITE_INDEXABLE n'est pas activé (voir lib/site.ts).
  ...(INDEXABLE ? {} : { robots: { index: false, follow: false } }),
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f0e8" },
    { media: "(prefers-color-scheme: dark)", color: "#100f0c" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Nom de transition posé à la main sur la racine : sans lui, React annule l'animation de la
    // page entière pendant une navigation (voir TransitionPage.tsx).
    <html
      lang="fr"
      suppressHydrationWarning
      className={`${titre.variable} ${texte.variable}`}
      style={{ viewTransitionName: "root" }}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_THEME }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        {/* Fil de lecture : avance avec le défilement, en CSS seul (globals.css). */}
        <div className="fil-lecture" aria-hidden="true" />
        <a href="#contenu" className="lien-evitement">
          Aller au contenu
        </a>
        <EnTete />
        <main id="contenu" className="flex-1">
          {children}
        </main>
        <PiedDePage />
        <SuiviTitreEnVol />
      </body>
    </html>
  );
}
