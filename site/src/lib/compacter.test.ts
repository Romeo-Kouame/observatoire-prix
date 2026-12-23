import { describe, expect, it } from "vitest";
import type { Prix, Produit, Tendance } from "./api";
import { compacter } from "./compacter";

const produit: Produit = { slug: "gombo-frais-dioula", produit: "Gombo frais dioula", categorie: "Légumes", section: "vegetale" };

function tendance(semaine: string, prix_median: number, type_suivi: Tendance["type_suivi"] = "moyen"): Tendance {
  return {
    semaine_debut: semaine,
    produit: produit.slug,
    produit_nom: produit.produit,
    categorie: produit.categorie,
    type_suivi,
    nb_regions: 2,
    prix_median,
    prix_min_regions: prix_median - 50,
    prix_max_regions: prix_median + 50,
    nb_regions_comparables: 0,
    variation_4_semaines_pct: null,
    nb_alertes_regionales: 0,
    alerte: false,
  } as Tendance;
}

function prix(semaine: string, region: string, valeur: number | null, extra: Partial<Prix> = {}): Prix {
  return {
    semaine_debut: semaine,
    produit: produit.slug,
    region,
    region_nom: region === "gbeke" ? "Gbêkê" : region === "poro" ? "Poro" : "Agnéby-Tiassa",
    ville: null,
    type_suivi: "moyen",
    prix_suivi: valeur,
    suspect: false,
    verification: null,
    ...extra,
  };
}

describe("compacter", () => {
  it("indexe chaque semaine une seule fois, dans l'ordre", () => {
    const d = compacter(produit, [tendance("2026-11-30", 895), tendance("2026-11-23", 880)], [prix("2026-12-07", "poro", 1000)]);
    expect(d.semaines).toEqual(["2026-11-23", "2026-11-30", "2026-12-07"]);
    expect(d.national.map((n) => [d.semaines[n.i], n.prix])).toEqual([
      ["2026-11-23", 880],
      ["2026-11-30", 895],
    ]);
    // Jours écoulés depuis 1970 : 7 jours entre deux lundis consécutifs.
    expect(d.jours[1] - d.jours[0]).toBe(7);
  });

  it("une case vide de l'OCPV ne crée ni semaine ni point", () => {
    const d = compacter(produit, [], [prix("2026-11-30", "poro", 900), prix("2026-12-07", "poro", null)]);
    expect(d.semaines).toEqual(["2026-11-30"]);
    expect(d.regions[0].points).toEqual([[0, 900, 0]]);
  });

  it("garde les prix douteux, marqués, avec leur vraie valeur", () => {
    const d = compacter(produit, [], [prix("2026-12-07", "gbeke", 30, { suspect: true })]);
    expect(d.regions[0].points).toEqual([[0, 30, 1]]);
  });

  it("garde le format de chaque semaine", () => {
    const d = compacter(produit, [tendance("2024-08-05", 600, "detail"), tendance("2025-02-10", 900, "moyen")], []);
    expect(d.formats).toEqual(["detail", "moyen"]);
  });

  it("classe les régions par nom et garde la ville du dernier relevé", () => {
    const d = compacter(produit, [], [
      prix("2026-12-07", "poro", 950, { ville: "Korhogo" }),
      prix("2026-11-30", "poro", 900, { ville: "Ancienne ville" }),
      prix("2026-11-30", "gbeke", 800),
      prix("2026-11-30", "agneby-tiassa", 700),
    ]);
    expect(d.regions.map((r) => r.nom)).toEqual(["Agnéby-Tiassa", "Gbêkê", "Poro"]);
    expect(d.regions[2].ville).toBe("Korhogo");
    expect(d.regions[2].points).toEqual([
      [0, 900, 0],
      [1, 950, 0],
    ]);
  });
});
