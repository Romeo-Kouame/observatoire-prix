// Typographie française des chiffres : espace fine insécable avant %, vrai signe moins,
// virgule décimale. Écrit à la main plutôt qu'avec Intl, pour un rendu identique partout.

const FINE = "\u202f";
const MOINS = "\u2212";

/** +29,2 %, −12,0 %, 0,0 % */
export function pct(v: number, decimales = 1) {
  const chiffres = Math.abs(v).toFixed(decimales);
  // Le signe suit la valeur arrondie : −0,04 s'écrit 0,0 %, pas −0,0 %.
  const signe = Number(chiffres) === 0 ? "" : v > 0 ? "+" : MOINS;
  return `${signe}${chiffres.replace(".", ",")}${FINE}%`;
}

/** 1 630 (séparateur de milliers : espace fine) */
export function nombre(n: number) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, FINE);
}

/** 1 630 F */
export function prix(n: number) {
  return `${nombre(n)}${FINE}F`;
}

const MOIS = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

function morceaux(iso: string) {
  const [a, m, j] = iso.split("-").map(Number);
  return { annee: a, mois: MOIS[m - 1], jour: j === 1 ? "1er" : String(j) };
}

/** 30 novembre 2026 */
export function dateLongue(iso: string) {
  const d = morceaux(iso);
  return `${d.jour} ${d.mois} ${d.annee}`;
}

/** 30 novembre, ou 30 novembre 2025 si l'année diffère de celle de référence. */
export function dateCourte(iso: string, anneeReference?: number) {
  const d = morceaux(iso);
  return anneeReference !== undefined && d.annee !== anneeReference
    ? `${d.jour} ${d.mois} ${d.annee}`
    : `${d.jour} ${d.mois}`;
}

/** du 2 au 30 novembre · du 3 novembre au 1er décembre · du 1er décembre 2025 au 5 janvier 2026 */
export function intervalle(debut: string, fin: string) {
  const a = morceaux(debut);
  const b = morceaux(fin);
  if (a.annee !== b.annee) return `du ${dateLongue(debut)} au ${dateLongue(fin)}`;
  if (a.mois !== b.mois) return `du ${a.jour} ${a.mois} au ${b.jour} ${b.mois}`;
  return `du ${a.jour} au ${b.jour} ${b.mois}`;
}

const LETTRES = ["Aucun", "Un", "Deux", "Trois", "Quatre", "Cinq", "Six", "Sept", "Huit", "Neuf", "Dix"];

/** Trois, Douze → 12 : en lettres jusqu'à dix, en chiffres au-delà. */
export function enLettres(n: number) {
  return LETTRES[n] ?? String(n);
}

/** a, b et c */
export function enumerer(mots: string[]) {
  if (mots.length <= 1) return mots.join("");
  return `${mots.slice(0, -1).join(", ")} et ${mots[mots.length - 1]}`;
}

/** « Tomate SODEFEL » → « tomate SODEFEL », pour un nom au milieu d'une phrase. */
export function enMinuscule(nom: string) {
  return nom.charAt(0).toLowerCase() + nom.slice(1);
}

/** Clé de recherche : sans accent, sans casse. */
export function cleRecherche(texte: string) {
  // Minuscules d'abord, pour que « Œ » devienne « œ » avant d'être remplacé.
  return texte
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/œ/g, "oe")
    .trim();
}
