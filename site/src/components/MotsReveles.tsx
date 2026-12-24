import { Fragment, type CSSProperties } from "react";

/**
 * Titre de section dont les mots s'allument un à un pendant le défilement (globals.css,
 * « Titres révélés »). Sur ordinateur seulement, et là où le navigateur sait lier une animation
 * au défilement ; ailleurs, le titre est simplement affiché.
 *
 * Les lecteurs d'écran lisent la phrase entière (texte masqué) et ignorent les mots découpés,
 * que certains liraient un par un.
 */
export function MotsReveles({ texte }: { texte: string }) {
  const mots = texte.split(" ");
  return (
    <>
      <span className="sr-only">{texte}</span>
      <span aria-hidden="true" className="revele" style={{ "--n": mots.length } as CSSProperties}>
        {mots.map((mot, k) => (
          // L'espace reste hors du mot : à la fin d'un bloc « inline-block », il serait supprimé.
          <Fragment key={k}>
            <span className="mot" style={{ "--k": k } as CSSProperties}>
              {mot}
            </span>
            {k < mots.length - 1 ? " " : null}
          </Fragment>
        ))}
      </span>
    </>
  );
}
