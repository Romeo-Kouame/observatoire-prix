import { ViewTransition, type ReactNode } from "react";

/**
 * Transition entre deux pages (API View Transitions du navigateur, pilotée par React).
 * Par défaut, l'ancienne page s'efface et la nouvelle apparaît en fondu. Les liens de semaine
 * portent un type (`semaine-precedente` ou `semaine-suivante`) : la page glisse alors dans le
 * sens du temps. Les animations sont dans globals.css, section « Transitions entre pages ».
 *
 * React n'anime que ce qu'il enveloppe dans <ViewTransition>, et il lui donne un nom. Si on
 * enveloppe toute la page, Chrome la photographie en entier, bien au-delà de l'écran. Mesuré sur
 * un changement de semaine (processeur ralenti 4 fois), cela faisait deux fois plus de travail
 * qu'une navigation sans transition. On n'enveloppe donc qu'un repère d'un pixel : il suffit à
 * déclencher la transition. L'animation porte sur la racine (root), dont le navigateur ne
 * photographie que la partie visible. React annule l'animation de la racine, sauf si <html>
 * porte un nom de transition posé à la main : c'est fait dans layout.tsx.
 *
 * À mettre dans chaque page.tsx, pas dans le layout : le layout reste en place d'une page à
 * l'autre, donc rien n'y entre ni n'en sort.
 */
export function TransitionPage({ children }: { children: ReactNode }) {
  return (
    <>
      {/* default="none" : rien quand la page reste en place (données revalidées, contenu qui
          finit de charger). Fixe : le repère reste à l'écran même quand la page défile, sinon
          React ne lancerait pas la transition. */}
      <ViewTransition enter="repere-page" exit="repere-page" default="none">
        <span aria-hidden="true" className="pointer-events-none fixed top-0 left-0 size-px" />
      </ViewTransition>
      {children}
    </>
  );
}
