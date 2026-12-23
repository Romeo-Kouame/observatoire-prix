import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page introuvable" };

export default function Introuvable() {
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-5 pt-20 pb-28 sm:px-8">
      <p className="surtitre">Erreur 404</p>
      <h1 className="font-titre text-[clamp(44px,6vw,80px)] leading-[0.98] font-bold tracking-[-0.035em]">
        Cette page n&apos;existe pas
      </h1>
      <p className="max-w-[34em] text-xl leading-normal text-pretty text-encre-2">
        L&apos;adresse est peut-être mal recopiée, ou la page a changé de place. Les prix de la
        semaine sont sur l&apos;accueil.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link href="/" className="flex h-12 items-center rounded-full bg-encre px-6 font-semibold text-carte transition-opacity hover:opacity-85">
          Retour à l&apos;accueil
        </Link>
        <Link href="/produits" className="flex h-12 items-center rounded-full border border-axe px-6 font-semibold text-encre transition-colors hover:bg-voile">
          Tous les produits
        </Link>
      </div>
    </div>
  );
}
