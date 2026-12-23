import type { Metadata } from "next";
import { Suspense } from "react";
import { FilAriane } from "@/components/FilAriane";
import { TitrePage } from "@/components/TitrePage";
import { ListeAvecAdresse, ListeProduits } from "@/components/produit/ListeProduits";
import { dateLongue } from "@/lib/format";
import { chargerListeProduits } from "@/lib/produit";

export const metadata: Metadata = {
  title: "Tous les produits",
  description:
    "Les produits vivriers suivis par l'OCPV en Côte d'Ivoire, par catégorie, avec leur prix médian et leur variation sur 4 semaines.",
};

async function Contenu() {
  const { semaine, liste } = await chargerListeProduits();
  return (
    <>
      <TitrePage surtitre={`${liste.length} produits suivis`} titre="Tous les produits">
        <p>
          {semaine
            ? `Prix médian national et variation sur 4 semaines, semaine du ${dateLongue(semaine)}. Un tiret : pas de prix fiable ou pas de variation calculable cette semaine-là.`
            : "Aucun bulletin n'est encore chargé."}
        </p>
      </TitrePage>
      <div className="pt-10">
        <Suspense fallback={<ListeProduits liste={liste} qInitial="" />}>
          <ListeAvecAdresse liste={liste} />
        </Suspense>
      </div>
    </>
  );
}

export default function PageProduits() {
  return (
    <div className="mx-auto max-w-[1200px] px-5 pb-24 sm:px-8">
      <div className="pt-4">
        <FilAriane etapes={[{ libelle: "Accueil", href: "/" }, { libelle: "Produits" }]} />
      </div>
      <Suspense fallback={<div className="h-[60vh]" aria-busy="true" />}>
        <Contenu />
      </Suspense>
    </div>
  );
}
