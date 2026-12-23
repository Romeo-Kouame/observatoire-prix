// Outils de dessin des graphiques : échelle linéaire, graduations rondes, essaim de points.

/** Fonction qui place une valeur du domaine sur la plage (en unités du SVG). */
export function echelle([d0, d1]: [number, number], [r0, r1]: [number, number]) {
  return (v: number) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
}

/** Graduations « rondes » (pas de 1, 2 ou 5 × 10ⁿ) qui couvrent [min, max]. */
export function graduations(min: number, max: number, cible = 6) {
  const brut = (max - min) / cible || 1;
  const puissance = 10 ** Math.floor(Math.log10(brut));
  const pas = [1, 2, 5, 10].map((m) => m * puissance).find((s) => s >= brut) ?? brut;
  const debut = Math.floor(min / pas) * pas;
  const fin = Math.ceil(max / pas) * pas;
  const valeurs: number[] = [];
  for (let v = debut; v <= fin + pas / 2; v += pas) valeurs.push(Math.round(v * 1000) / 1000);
  return valeurs;
}

/**
 * Essaim : les points gardent leur abscisse exacte et s'écartent verticalement quand ils se
 * touchent (0, −pas, +pas, −2 pas…). Renvoie le décalage vertical de chaque point.
 * Les abscisses doivent être triées.
 */
export function essaim(xs: number[], rayon: number, pas: number, niveaux = 2) {
  const decalages = [0];
  for (let n = 1; n <= niveaux; n++) decalages.push(-n * pas, n * pas);
  const places: { x: number; y: number }[] = [];
  const minimum = (2 * rayon + 1) ** 2;
  return xs.map((x) => {
    const libre =
      decalages.find((y) => places.every((p) => (p.x - x) ** 2 + (p.y - y) ** 2 >= minimum)) ??
      decalages[decalages.length - 1];
    places.push({ x, y: libre });
    return libre;
  });
}
