// Tracé des courbes de prix : quelles semaines relier, et où poser les étiquettes. Fonctions pures.
import type { Format } from "./donnees-produit";

export type Point = { i: number; v: number; douteux: boolean };

/**
 * Découpe une série en morceaux de courbe. Deux semaines ne sont reliées que si elles se
 * suivent (7 jours d'écart) et ont le même format de bulletin : une semaine sans bulletin
 * reste un trou, on n'interpole rien. Un prix douteux coupe la courbe et reste visible.
 *
 * `jours[i]` et `formats[i]` décrivent la semaine d'indice i.
 */
export function decouper(
  points: Point[],
  jours: number[],
  formats: Format[],
  X: (jour: number) => number,
  Y: (v: number) => number,
) {
  const chemins: string[] = [];
  const isoles: Point[] = [];
  const douteux: Point[] = [];
  let courant: Point[] = [];
  const fermer = () => {
    if (courant.length >= 2) chemins.push(courant.map((p, k) => `${k ? "L" : "M"}${X(jours[p.i]).toFixed(1)},${Y(p.v).toFixed(1)}`).join(""));
    else if (courant.length === 1) isoles.push(courant[0]);
    courant = [];
  };
  for (const p of points) {
    if (p.douteux) {
      fermer();
      douteux.push(p);
      continue;
    }
    const avant = courant[courant.length - 1];
    if (avant && (jours[p.i] - jours[avant.i] !== 7 || formats[p.i] !== formats[avant.i])) fermer();
    courant.push(p);
  }
  fermer();
  return { chemins, isoles, douteux };
}

/** Écarte verticalement des étiquettes trop proches (au moins `ecart` pixels entre deux). */
export function espacer<T extends { y: number }>(etiquettes: T[], ecart: number, min: number, max: number) {
  const triees = [...etiquettes].sort((a, b) => a.y - b.y);
  for (let k = 1; k < triees.length; k++) triees[k].y = Math.max(triees[k].y, triees[k - 1].y + ecart);
  const depassement = (triees.at(-1)?.y ?? 0) - max;
  if (depassement > 0) for (const e of triees) e.y = Math.max(min, e.y - depassement);
  return triees;
}
