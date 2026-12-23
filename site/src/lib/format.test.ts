import { describe, expect, it } from "vitest";
import { cleRecherche, dateCourte, dateLongue, enLettres, enumerer, intervalle, nombre, pct, prix } from "./format";

const FINE = "\u202f";
const MOINS = "\u2212";

describe("pct", () => {
  it("met le signe, la virgule et une espace fine avant %", () => {
    expect(pct(29.2)).toBe(`+29,2${FINE}%`);
    expect(pct(-12)).toBe(`${MOINS}12,0${FINE}%`);
    expect(pct(15, 0)).toBe(`+15${FINE}%`);
  });

  it("n'affiche pas de signe pour zéro", () => {
    expect(pct(0)).toBe(`0,0${FINE}%`);
  });

  it("n'affiche pas « −0,0 % » quand l'arrondi donne zéro", () => {
    expect(pct(-0.04)).toBe(`0,0${FINE}%`);
    expect(pct(0.04)).toBe(`0,0${FINE}%`);
  });
});

describe("nombre et prix", () => {
  it("sépare les milliers par une espace fine insécable", () => {
    expect(nombre(1630)).toBe(`1${FINE}630`);
    expect(nombre(1234567)).toBe(`1${FINE}234${FINE}567`);
    expect(nombre(470)).toBe("470");
  });

  it("arrondit au franc", () => {
    expect(nombre(999.6)).toBe(`1${FINE}000`);
    expect(prix(1070)).toBe(`1${FINE}070${FINE}F`);
  });
});

describe("dates", () => {
  it("écrit « 1er » pour le premier du mois", () => {
    expect(dateLongue("2026-12-01")).toBe("1er décembre 2026");
    expect(dateLongue("2026-11-30")).toBe("30 novembre 2026");
  });

  it("n'écrit l'année que si elle diffère de celle de référence", () => {
    expect(dateCourte("2026-11-30", 2026)).toBe("30 novembre");
    expect(dateCourte("2025-12-01", 2026)).toBe("1er décembre 2025");
    expect(dateCourte("2026-08-03")).toBe("3 août");
  });

  it("raccourcit un intervalle selon ce que les deux dates partagent", () => {
    expect(intervalle("2026-11-02", "2026-11-30")).toBe("du 2 au 30 novembre");
    expect(intervalle("2026-11-03", "2026-12-01")).toBe("du 3 novembre au 1er décembre");
    expect(intervalle("2025-12-01", "2026-01-05")).toBe("du 1er décembre 2025 au 5 janvier 2026");
  });
});

describe("texte", () => {
  it("écrit les petits nombres en lettres", () => {
    expect(enLettres(0)).toBe("Aucun");
    expect(enLettres(3)).toBe("Trois");
    expect(enLettres(12)).toBe("12");
  });

  it("énumère avec « et » avant le dernier", () => {
    expect(enumerer([])).toBe("");
    expect(enumerer(["le gombo"])).toBe("le gombo");
    expect(enumerer(["le gombo", "la tomate", "le piment"])).toBe("le gombo, la tomate et le piment");
  });

  it("cherche sans accent ni casse", () => {
    expect(cleRecherche("  Gbêkê ")).toBe("gbeke");
    expect(cleRecherche("Viande de bœuf")).toBe("viande de boeuf");
    expect(cleRecherche("BŒUF")).toBe("boeuf");
  });
});
