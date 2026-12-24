import { Fragment, type CSSProperties } from "react";

/**
 * Mots forts du chapô, surlignés au feutre de gauche à droite, une fois, après le titre
 * (globals.css, « Surligneur »).
 *
 * Chaque mot porte sa propre bande, qui s'étire par scaleX, l'une après l'autre (--k) : la
 * carte graphique s'en charge. Animer la taille d'un fond sur toute l'expression aurait suivi les
 * retours à la ligne, mais sur le fil principal : pendant l'entrée des graphiques de la page
 * produit, cela suffisait à faire recalculer leur style à chaque image (Lighthouse : blocage
 * médian 267 → 560 ms).
 */
export function Surligne({ texte }: { texte: string }) {
  const mots = texte.split(" ");
  return (
    <strong className="surligne font-semibold text-encre">
      {mots.map((mot, k) => (
        <Fragment key={k}>
          <span className="trait" style={{ "--k": k } as CSSProperties}>
            {mot}
          </span>
          {k < mots.length - 1 ? " " : null}
        </Fragment>
      ))}
    </strong>
  );
}
