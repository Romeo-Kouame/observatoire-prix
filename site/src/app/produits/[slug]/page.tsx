import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SqueletteSemaine } from "@/components/accueil/SqueletteSemaine";
import { VueProduit } from "@/components/produit/VueProduit";
import { lireProduits } from "@/lib/api";
import { chargerProduit, produitsAConstruire } from "@/lib/produit";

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
    description: `${produit.produit} : historique des prix en Côte d'Ivoire, semaine par semaine et région par région, d'après les bulletins de l'OCPV. Comparaison entre régions et export CSV.`,
  };
}

async function Contenu({ params }: { params: PageProps<"/produits/[slug]">["params"] }) {
  const { slug } = await params;
  const donnees = await chargerProduit(slug);
  if (!donnees) notFound();
  return <VueProduit d={donnees} />;
}

export default function PageProduit(props: PageProps<"/produits/[slug]">) {
  return (
    <Suspense fallback={<SqueletteSemaine />}>
      <Contenu params={props.params} />
    </Suspense>
  );
}
