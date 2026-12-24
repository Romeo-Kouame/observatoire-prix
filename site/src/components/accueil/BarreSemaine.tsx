import Link from "next/link";
import type { Navigation } from "@/lib/accueil";
import { dateCourte, dateLongue } from "@/lib/format";
import { lienSemaine } from "@/lib/semaines";

const LIEN =
  "inline-flex min-h-11 items-center gap-1.5 text-encre-2 transition-colors hover:text-encre";

/** Semaine affichée, semaines comparables voisines, source et unité. */
export function BarreSemaine({ semaine, nav }: { semaine: string; nav: Navigation }) {
  const annee = Number(semaine.slice(0, 4));
  return (
    // Nommée : pendant un changement de semaine, elle reste en place (fondu) et seul le contenu
    // glisse.
    <div className="barre-semaine border-y border-filet" style={{ viewTransitionName: "barre-semaine" }}>
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-6 px-5 py-1 text-sm sm:px-8">
        <nav aria-label="Changer de semaine" className="flex flex-wrap items-center gap-x-6">
          {nav.precedente ? (
            <Link href={lienSemaine(nav.calendrier, nav.precedente)} transitionTypes={["semaine-precedente"]} data-lien-semaine className={LIEN}>
              <span aria-hidden="true">←</span>
              <span className="sr-only">Semaine précédente : </span>
              {dateCourte(nav.precedente, annee)}
            </Link>
          ) : null}
          <strong className="font-semibold">Semaine du {dateLongue(semaine)}</strong>
          {nav.suivante ? (
            <Link href={lienSemaine(nav.calendrier, nav.suivante)} transitionTypes={["semaine-suivante"]} data-lien-semaine className={LIEN}>
              <span className="sr-only">Semaine suivante : </span>
              {dateCourte(nav.suivante, annee)}
              <span aria-hidden="true">→</span>
            </Link>
          ) : null}
        </nav>
        <span className="py-2 text-encre-2">
          Source : bulletins hebdomadaires de l&apos;OCPV · prix en FCFA par kg
        </span>
      </div>
    </div>
  );
}
