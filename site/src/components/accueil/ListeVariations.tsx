import { LienProduit } from "@/components/LienProduit";
import type { Tendance } from "@/lib/api";
import { echelle, essaim } from "@/lib/graphique";
import { nombre, pct } from "@/lib/format";
import { SEUIL_NATIONAL, SEUIL_REGIONAL, type PointRegion, type Sens } from "@/lib/seuils";

const L = 270;
const H = 48;

/** Petite bande : les régions d'un produit, sur une échelle commune à toute la liste. */
function BandeRegions({ points, mediane, X, nom }: { points: PointRegion[]; mediane: number; X: (v: number) => number; nom: string }) {
  const xs = points.map((p) => X(p.variation));
  const ys = essaim(xs, 4, 9, 2).map((d) => H / 2 + d);
  const alertes = points.filter((p) => p.alerte).length;
  return (
    <svg
      viewBox={`0 0 ${L} ${H}`}
      role="img"
      aria-label={`${nom} : variation sur 4 semaines dans ${points.length} régions, médiane ${pct(mediane)}, ${alertes} régions à ${pct(SEUIL_REGIONAL, 0)} ou plus.`}
      className="h-auto w-full max-w-[270px] flex-[0_1_270px] overflow-visible"
    >
      <line x1={6} x2={L - 6} y1={H / 2} y2={H / 2} className="stroke-filet" strokeWidth={1} />
      <line x1={X(SEUIL_REGIONAL)} x2={X(SEUIL_REGIONAL)} y1={2} y2={H - 2} className="stroke-encre-3" strokeWidth={1.5} strokeDasharray="4 3" />
      {points.map((p, i) => (
        <circle
          key={p.slug}
          cx={xs[i]}
          cy={ys[i]}
          r={4}
          className={p.alerte ? "fill-hausse stroke-carte" : "fill-neutre stroke-carte"}
          strokeWidth={1.5}
        >
          <title>{`${p.nom} : ${pct(p.variation)}`}</title>
        </circle>
      ))}
      <line x1={X(mediane)} x2={X(mediane)} y1={0} y2={H} className="stroke-encre" strokeWidth={2} />
    </svg>
  );
}

/** Une ligne par produit en hausse (ou en baisse) nette, de la plus forte à la plus faible. */
export function ListeVariations({ tendances, regions, sens }: { tendances: Tendance[]; regions: Record<string, PointRegion[]>; sens: Exclude<Sens, "neutre"> }) {
  // Même échelle pour toutes les lignes : les bandes se comparent d'un coup d'œil.
  const toutes = tendances.flatMap((t) => regions[t.produit] ?? []).map((p) => p.variation);
  const X = echelle([Math.min(-80, ...toutes), Math.max(SEUIL_REGIONAL + 50, ...toutes)], [6, L - 6]);

  return (
    <div className="overflow-clip rounded-3xl bg-carte">
      {tendances.map((t, i) => {
        const points = regions[t.produit] ?? [];
        const v = t.variation_4_semaines_pct as number;
        const compte = sens === "hausse" ? points.filter((p) => p.alerte).length : points.filter((p) => p.variation < 0).length;
        const part = points.length ? (compte / points.length) * 100 : 0;
        return (
          <LienProduit
            key={t.produit}
            slug={t.produit}
            className="entre-au-defilement group flex flex-wrap items-center gap-x-8 gap-y-4 px-6 py-6 transition-colors not-first:border-t not-first:border-filet hover:bg-voile sm:px-7"
          >
            <span className="w-6 flex-none text-sm font-semibold text-encre-3 tabular-nums">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="flex min-w-0 flex-[1_1_210px] flex-col gap-1">
              <strong data-nom-produit className="self-start font-titre text-2xl leading-[1.15] font-[650] tracking-[-0.015em]">{t.produit_nom}</strong>
              <span className="text-sm text-encre-2">
                {t.categorie} · {nombre(t.prix_median)}&#8239;F/kg en médiane
              </span>
            </span>
            <span className="flex flex-[0_0_150px] flex-col gap-1">
              <span className={`text-[34px] leading-none font-semibold tracking-[-0.03em] ${sens === "hausse" ? "text-hausse-texte" : "text-baisse-texte"}`}>
                {pct(v)}
              </span>
              <span className="text-xs text-encre-3">médiane des régions</span>
            </span>
            <BandeRegions points={points} mediane={v} X={X} nom={t.produit_nom} />
            <span className="flex flex-[1_1_170px] flex-col gap-2">
              <span className="text-sm text-encre-2">
                <strong className="font-semibold text-encre">
                  {compte} {compte > 1 ? "régions" : "région"}
                </strong>{" "}
                sur {points.length} {sens === "hausse" ? `à ${pct(SEUIL_REGIONAL, 0)} ou plus` : "en baisse"}
              </span>
              <span className="block h-1.5 overflow-clip rounded-[3px] bg-filet">
                <span
                  className={`pousse-au-defilement block h-full rounded-[3px] ${sens === "hausse" ? "bg-hausse" : "bg-baisse"}`}
                  style={{ width: `${part}%` }}
                />
              </span>
            </span>
            <span aria-hidden="true" className="text-[22px] transition-transform duration-[350ms] ease-sortie group-hover:translate-x-1.5">
              →
            </span>
          </LienProduit>
        );
      })}
    </div>
  );
}

/** Pas de hausse (ou de baisse) nette : on le dit, puis on montre les plus forts mouvements. */
export function AucuneVariationNette({ sens, proches }: { sens: Exclude<Sens, "neutre">; proches: Tendance[] }) {
  const mot = sens === "hausse" ? "monte" : "baisse";
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] items-center gap-x-14 gap-y-6 rounded-3xl bg-carte px-6 py-8 sm:px-8 sm:py-9">
      <p className="text-lg leading-normal text-encre-2">
        Aucun produit ne {mot} de {SEUIL_NATIONAL}&#8239;% ou plus en 4 semaines.
      </p>
      {proches.length ? (
        <div className="flex flex-col gap-2.5">
          <p className="text-[13px] text-encre-2">
            {sens === "hausse" ? "Les plus fortes hausses" : "Les plus fortes baisses"}, sous le seuil
          </p>
          {proches.map((t) => (
            <LienProduit
              key={t.produit}
              slug={t.produit}
              className="flex items-center justify-between gap-4 rounded-[14px] border border-filet px-[18px] py-3.5 transition-colors hover:bg-voile"
            >
              <span data-nom-produit className="font-semibold">{t.produit_nom}</span>
              <span className={`font-semibold tabular-nums ${sens === "hausse" ? "text-hausse-texte" : "text-baisse-texte"}`}>
                {pct(t.variation_4_semaines_pct as number)}
              </span>
            </LienProduit>
          ))}
        </div>
      ) : null}
    </div>
  );
}
