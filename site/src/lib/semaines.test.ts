import { describe, expect, it } from "vitest";
import type { Semaine } from "./api";
import { decaler, estComparable, lienSemaine, lireCalendrier, semaineParDefaut, voisines } from "./semaines";

/** Semaines de l'API : la date du lundi, avec ou sans bulletin chargé. */
function semaines(avec: string[], sans: string[] = []): Semaine[] {
  const ligne = (s: string, bulletin_disponible: boolean): Semaine => ({
    semaine_debut: s,
    semaine_fin: decaler(s, 6),
    annee: Number(s.slice(0, 4)),
    numero_semaine: 0,
    bulletin_disponible,
    url: null,
  });
  return [...avec.map((s) => ligne(s, true)), ...sans.map((s) => ligne(s, false))];
}

describe("decaler", () => {
  it("passe les fins de mois et d'année", () => {
    expect(decaler("2026-12-07", -28)).toBe("2026-11-09");
    expect(decaler("2026-01-05", -28)).toBe("2025-12-08");
    expect(decaler("2024-02-26", 7)).toBe("2024-03-04"); // 2024 est bissextile
  });
});

describe("calendrier", () => {
  // Cas réel de décembre 2026 : le bulletin du 9 novembre manque, donc le 7 décembre n'a pas
  // de point de comparaison ; la dernière semaine comparable est le 30 novembre.
  const cal = lireCalendrier(
    semaines(["2026-10-05", "2026-10-12", "2026-10-26", "2026-11-02", "2026-11-23", "2026-11-30", "2026-12-07"], ["2026-11-09", "2026-11-16"]),
  );

  it("ne compare une semaine qu'à celle d'il y a exactement 4 semaines", () => {
    expect(cal.comparables).toEqual(["2026-11-02", "2026-11-23", "2026-11-30"]);
    expect(estComparable(cal, "2026-12-07")).toBe(false);
    expect(estComparable(cal, "2026-11-30")).toBe(true);
  });

  it("une semaine sans bulletin n'est jamais comparable, même avec une référence", () => {
    expect(estComparable(cal, "2026-11-09")).toBe(false);
  });

  it("montre par défaut la dernière semaine comparable, pas le dernier bulletin", () => {
    expect(cal.dernierBulletin).toBe("2026-12-07");
    expect(semaineParDefaut(cal)).toBe("2026-11-30");
  });

  it("navigue d'une semaine comparable à l'autre", () => {
    expect(voisines(cal, "2026-11-23")).toEqual({ precedente: "2026-11-02", suivante: "2026-11-30" });
    expect(voisines(cal, "2026-11-30")).toEqual({ precedente: "2026-11-23", suivante: null });
  });

  it("la semaine par défaut a pour adresse l'accueil", () => {
    expect(lienSemaine(cal, "2026-11-30")).toBe("/");
    expect(lienSemaine(cal, "2026-11-02")).toBe("/semaines/2026-11-02");
  });

  it("sans aucune semaine comparable, pas de semaine par défaut", () => {
    const vide = lireCalendrier(semaines(["2026-12-07"]));
    expect(vide.comparables).toEqual([]);
    expect(semaineParDefaut(vide)).toBeNull();
  });
});
