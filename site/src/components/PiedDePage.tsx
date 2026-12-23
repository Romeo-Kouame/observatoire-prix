import Link from "next/link";
import { CONDITIONS_URL, DEPOT_URL, PORTAIL_URL } from "@/lib/site";

export function PiedDePage() {
  return (
    <footer className="border-t border-filet bg-carte">
      <div className="mx-auto grid max-w-[1200px] grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-x-12 gap-y-8 px-5 pt-12 pb-14 text-sm leading-relaxed text-encre-2 sm:px-8">
        <p className="text-pretty">
          <strong className="font-semibold text-encre">Source.</strong> Bulletins hebdomadaires de
          l&apos;Office d&apos;aide à la commercialisation des produits vivriers (OCPV), publiés sur{" "}
          <a href={PORTAIL_URL} className="underline decoration-axe underline-offset-3 hover:text-encre">
            economie-ivoirienne.ci
          </a>
          . Prix en FCFA par kg, tels que publiés.
        </p>
        <p className="text-pretty">
          <strong className="font-semibold text-encre">Nos calculs.</strong> Les variations, les
          hausses nettes et les alertes sont calculées par l&apos;Observatoire : ce ne sont pas des
          chiffres officiels. Réutilisation non commerciale, en citant la source (
          <a href={CONDITIONS_URL} className="underline decoration-axe underline-offset-3 hover:text-encre">
            conditions du portail
          </a>
          ).
        </p>
        <nav aria-label="Pied de page">
          <ul className="flex flex-col gap-1.5">
            <li><Link href="/methode" className="text-encre hover:underline">Méthode et sources</Link></li>
            <li><Link href="/api" className="text-encre hover:underline">API et téléchargements</Link></li>
            <li><a href={DEPOT_URL} className="text-encre hover:underline">Code source</a></li>
            <li><Link href="/mentions-legales" className="text-encre hover:underline">Mentions légales</Link></li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
