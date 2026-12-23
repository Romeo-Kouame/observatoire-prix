// Calendrier des bulletins et choix de la semaine à afficher. Fonctions pures.
import type { Semaine } from "./api";

/** Écart entre une semaine et celle qui sert de comparaison (dbt : semaine_debut - 28). */
export const ECART_JOURS = 28;

/** Ajoute des jours à une date ISO (AAAA-MM-JJ), en UTC pour éviter les décalages d'heure. */
export function decaler(iso: string, jours: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
}

export type Calendrier = {
  /** Semaines dont le bulletin est chargé. */
  avecBulletin: Set<string>;
  /** Toutes les semaines connues, avec ou sans bulletin. */
  connues: Set<string>;
  /** Semaines comparables, de la plus ancienne à la plus récente. */
  comparables: string[];
  dernierBulletin: string | null;
};

/**
 * Une semaine est comparable si son bulletin et celui d'il y a 4 semaines sont chargés.
 * C'est la condition de dbt pour calculer une variation : on ne compare jamais à une autre
 * semaine que celle-là, et on n'interpole rien.
 */
export function lireCalendrier(semaines: Semaine[]): Calendrier {
  const avecBulletin = new Set(semaines.filter((s) => s.bulletin_disponible).map((s) => s.semaine_debut));
  const connues = new Set(semaines.map((s) => s.semaine_debut));
  const comparables = [...avecBulletin].filter((s) => avecBulletin.has(decaler(s, -ECART_JOURS))).sort();
  const dernierBulletin = [...avecBulletin].sort().at(-1) ?? null;
  return { avecBulletin, connues, comparables, dernierBulletin };
}

export function estComparable(cal: Calendrier, semaine: string) {
  return cal.avecBulletin.has(semaine) && cal.avecBulletin.has(decaler(semaine, -ECART_JOURS));
}

/** Semaine montrée par défaut : la dernière comparable. */
export function semaineParDefaut(cal: Calendrier) {
  return cal.comparables.at(-1) ?? null;
}

/** Semaines comparables voisines, pour la barre de navigation. */
export function voisines(cal: Calendrier, semaine: string) {
  const avant = cal.comparables.filter((s) => s < semaine);
  const apres = cal.comparables.filter((s) => s > semaine);
  return { precedente: avant.at(-1) ?? null, suivante: apres[0] ?? null };
}

/** Adresse d'une semaine : l'accueil pour la semaine par défaut, sinon /semaines/<date>. */
export function lienSemaine(cal: Calendrier, semaine: string) {
  return semaine === semaineParDefaut(cal) ? "/" : `/semaines/${semaine}`;
}
