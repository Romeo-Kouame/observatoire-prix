import { describe, expect, it } from "vitest";
import { echelle, essaim, graduations } from "./graphique";

describe("echelle", () => {
  it("place les valeurs linéairement, y compris sur un axe inversé", () => {
    const y = echelle([0, 2000], [366, 34]);
    expect(y(0)).toBe(366);
    expect(y(2000)).toBe(34);
    expect(y(1000)).toBe(200);
  });
});

describe("graduations", () => {
  it("donne des pas ronds qui couvrent les valeurs", () => {
    expect(graduations(0, 1830, 5)).toEqual([0, 500, 1000, 1500, 2000]);
    expect(graduations(0, 640, 4)).toEqual([0, 200, 400, 600, 800]);
    expect(graduations(-20, 35, 6)).toEqual([-20, -10, 0, 10, 20, 30, 40]);
  });

  it("ne boucle pas quand min = max", () => {
    expect(graduations(0, 0).length).toBeGreaterThan(0);
  });
});

describe("essaim", () => {
  it("écarte les points qui se touchent, sans changer leur abscisse", () => {
    const rayon = 5;
    const xs = [10, 12, 14, 40];
    const dy = essaim(xs, rayon, 11);
    // Aucun couple de points ne se chevauche.
    for (let a = 0; a < xs.length; a++) {
      for (let b = a + 1; b < xs.length; b++) {
        expect((xs[a] - xs[b]) ** 2 + (dy[a] - dy[b]) ** 2).toBeGreaterThanOrEqual((2 * rayon + 1) ** 2);
      }
    }
    expect(dy[3]).toBe(0); // un point isolé reste sur la ligne
  });
});
