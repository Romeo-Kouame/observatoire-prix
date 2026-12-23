import Link from "next/link";

// Accueil provisoire : le tableau de la semaine arrive à l'étape 3.4.
export default function Accueil() {
  return (
    <div className="mx-auto max-w-[1200px] px-5 pt-14 pb-24 sm:px-8 sm:pt-20">
      <p className="surtitre apparait">Prix des marchés vivriers · Côte d&apos;Ivoire</p>
      <h1 className="mt-6 font-titre text-[clamp(52px,6.9vw,100px)] leading-[0.94] font-bold tracking-[-0.035em]">
        <span className="ligne-masquee">
          <span>Quoi de neuf</span>
        </span>
        <span className="ligne-masquee">
          <span className="[--delai:.09s]">cette semaine&nbsp;?</span>
        </span>
      </h1>
      <p className="apparait mt-8 max-w-[34em] text-xl leading-normal text-pretty text-encre-2 [--delai:.25s]">
        Chaque semaine, l&apos;OCPV publie les prix d&apos;une trentaine de produits dans 24 régions et
        districts. L&apos;Observatoire les garde, les compare et signale les hausses.
      </p>
      <div className="apparait mt-10 flex flex-wrap gap-3 [--delai:.35s]">
        <Link
          href="/methode"
          className="flex h-12 items-center rounded-full bg-encre px-6 font-semibold text-carte transition-opacity hover:opacity-85"
        >
          Lire la méthode
        </Link>
        <Link
          href="/api"
          className="flex h-12 items-center rounded-full border border-axe px-6 font-semibold text-encre transition-colors hover:bg-voile"
        >
          Utiliser l&apos;API
        </Link>
      </div>
    </div>
  );
}
