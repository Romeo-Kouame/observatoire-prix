import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TransitionPage } from "@/components/TransitionPage";
import { SqueletteSemaine } from "@/components/accueil/SqueletteSemaine";
import { VueProduit } from "@/components/produit/VueProduit";
import { lireProduits } from "@/lib/api";
import type { DonneesProduit } from "@/lib/donnees-produit";
import { chargerProduit, produitsAConstruire } from "@/lib/produit";
import { API_URL, CONDITIONS_URL, PORTAIL_URL, SITE_URL } from "@/lib/site";

// Les produits en hausse de la semaine sont construits au build ; les autres à leur première
// visite, puis gardés en cache comme l'accueil.
export async function generateStaticParams() {
  return (await produitsAConstruire()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/produits/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const produit = (await lireProduits()).find((p) => p.slug === slug);
  if (!produit) return {};
  // « Prix du » ne marche pas pour tous (tomate, arachides) : le nom vient en tête.
  return {
    title: `${produit.produit} : prix en Côte d'Ivoire`,
    alternates: { canonical: `/produits/${slug}` },
    description: `${produit.produit} : historique des prix en Côte d'Ivoire, semaine par semaine et région par région, d'après les bulletins de l'OCPV. Comparaison entre régions et export CSV.`,
  };
}

async function Contenu({ params }: { params: PageProps<"/produits/[slug]">["params"] }) {
  const { slug } = await params;
  const donnees = await chargerProduit(slug);
  if (!donnees) notFound();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jeuDeDonnees(donnees) }} />
      <VueProduit d={donnees} />
    </>
  );
}

/**
 * Données structurées schema.org/Dataset : elles rendent l'historique trouvable dans Google
 * Dataset Search, avec sa source (l'OCPV), sa période, sa licence et le lien CSV.
 */
function jeuDeDonnees(d: DonneesProduit) {
  const premiere = d.semaines[0];
  const derniere = d.semaines.at(-1);
  const donnees = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: `${d.nom} : prix hebdomadaires en Côte d'Ivoire, par région`,
    description: `Prix en FCFA par kg du produit « ${d.nom} » (${d.categorie.toLowerCase()}), relevés chaque semaine dans les régions de Côte d'Ivoire et publiés par l'OCPV. Les prix sont repris tels que publiés ; les prix douteux sont marqués, jamais corrigés. Les médianes et les variations sont calculées par l'Observatoire et ne sont pas des chiffres officiels.`,
    url: `${SITE_URL}/produits/${d.slug}`,
    inLanguage: "fr",
    isAccessibleForFree: true,
    license: CONDITIONS_URL,
    creator: { "@type": "Organization", name: "Observatoire des prix alimentaires en Côte d'Ivoire", url: SITE_URL },
    isBasedOn: {
      "@type": "CreativeWork",
      name: "Bulletins hebdomadaires des prix des produits vivriers",
      url: PORTAIL_URL,
      publisher: { "@type": "Organization", name: "Office d'aide à la commercialisation des produits vivriers (OCPV)" },
    },
    ...(premiere && derniere ? { temporalCoverage: `${premiere}/${derniere}` } : {}),
    spatialCoverage: { "@type": "Place", name: "Côte d'Ivoire" },
    variableMeasured: "Prix en FCFA par kg",
    distribution: [
      { "@type": "DataDownload", encodingFormat: "text/csv", contentUrl: `${API_URL}/prix/?produit=${d.slug}&format=csv` },
      { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: `${API_URL}/prix/?produit=${d.slug}` },
    ],
  };
  // « < » échappé : le texte ne peut pas fermer la balise script.
  return JSON.stringify(donnees).replace(/</g, "\\u003c");
}

export default function PageProduit(props: PageProps<"/produits/[slug]">) {
  return (
    <TransitionPage>
      <Suspense fallback={<SqueletteSemaine />}>
        <Contenu params={props.params} />
      </Suspense>
    </TransitionPage>
  );
}
