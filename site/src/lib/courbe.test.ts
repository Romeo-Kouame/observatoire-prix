import { describe, expect, it } from "vitest";
import { decouper, espacer, type Point } from "./courbe";
import type { Format } from "./donnees-produit";

// Axe simple : x = jour, y = valeur. Les chemins SVG se lisent alors directement.
const X = (j: number) => j;
const Y = (v: number) => v;
const p = (i: number, v: number, douteux = false): Point => ({ i, v, douteux });

describe("decouper", () => {
  it("relie des semaines consécutives du même format", () => {
    const jours = [0, 7, 14];
    const formats: Format[] = ["moyen", "moyen", "moyen"];
    const r = decouper([p(0, 100), p(1, 110), p(2, 120)], jours, formats, X, Y);
    expect(r.chemins).toEqual(["M0.0,100.0L7.0,110.0L14.0,120.0"]);
    expect(r.isoles).toEqual([]);
  });

  it("laisse un trou pour une semaine sans bulletin : rien n'est interpolé", () => {
    const jours = [0, 7, 21, 28]; // la semaine du jour 14 manque
    const formats: Format[] = ["moyen", "moyen", "moyen", "moyen"];
    const r = decouper([p(0, 100), p(1, 110), p(2, 130), p(3, 140)], jours, formats, X, Y);
    expect(r.chemins).toEqual(["M0.0,100.0L7.0,110.0", "M21.0,130.0L28.0,140.0"]);
  });

  it("ne relie jamais les deux formats de bulletin, même à 7 jours d'écart", () => {
    const jours = [0, 7, 14, 21];
    const formats: Format[] = ["detail", "detail", "moyen", "moyen"];
    const r = decouper([p(0, 100), p(1, 110), p(2, 300), p(3, 310)], jours, formats, X, Y);
    expect(r.chemins).toEqual(["M0.0,100.0L7.0,110.0", "M14.0,300.0L21.0,310.0"]);
  });

  it("garde un point seul entre deux trous, sans le relier", () => {
    const jours = [0, 14, 28];
    const formats: Format[] = ["moyen", "moyen", "moyen"];
    const r = decouper([p(0, 100), p(1, 110), p(2, 120)], jours, formats, X, Y);
    expect(r.chemins).toEqual([]);
    expect(r.isoles.map((q) => q.i)).toEqual([0, 1, 2]);
  });

  it("un prix douteux coupe la courbe et reste visible à part", () => {
    const jours = [0, 7, 14, 21, 28];
    const formats: Format[] = Array(5).fill("moyen");
    const r = decouper([p(0, 300), p(1, 310), p(2, 30, true), p(3, 320), p(4, 330)], jours, formats, X, Y);
    expect(r.chemins).toEqual(["M0.0,300.0L7.0,310.0", "M21.0,320.0L28.0,330.0"]);
    expect(r.douteux).toEqual([p(2, 30, true)]);
  });

  it("une série vide ne dessine rien", () => {
    expect(decouper([], [], [], X, Y)).toEqual({ chemins: [], isoles: [], douteux: [] });
  });
});

describe("espacer", () => {
  it("écarte les étiquettes trop proches et reste dans le cadre", () => {
    const r = espacer([{ y: 100 }, { y: 104 }, { y: 106 }], 16, 0, 400);
    expect(r.map((e) => e.y)).toEqual([100, 116, 132]);
    const bas = espacer([{ y: 395 }, { y: 398 }], 16, 0, 400);
    expect(bas.map((e) => e.y)).toEqual([384, 400]);
  });
});
