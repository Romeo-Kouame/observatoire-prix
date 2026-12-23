import Link from "next/link";
import type { Tendance } from "@/lib/api";
import { enLettres, nombre, pct } from "@/lib/format";
import { SEUIL_REGIONAL, type PointRegion, type Sens } from "@/lib/seuils";
import { NuageRegions } from "./NuageRegions";
import { TableauDeplie } from "./TableauDeplie";

const TITRES: Record<Sens, string> = {
  hausse: "La plus forte hausse",
  baisse: "La plus forte baisse",
  neutre: "Le plus grand mouvement",
};

const COULEUR: Record<Sens, string> = {
  hausse: "text-hausse-texte",
  baisse: "text-baisse-texte",
  neutre: "text-encre",
};

function phraseAlertes(n: number) {
  if (n === 0) return `Aucune n'atteint le seuil d'alerte de ${pct(SEUIL_REGIONAL, 0)}.`;
  const qui = n === 1 ? "Dans l'une d'entre elles" : `Dans ${enLettres(n).toLowerCase()} d'entre elles`;
  return `${qui}, la hausse atteint ${pct(SEUIL_REGIONAL, 0)} ou plus.`;
}

/** Le produit qui bouge le plus : grand chiffre, puis un point par région. */
export function CarteVedette({ tendance, sens, regions }: { tendance: Tendance; sens: Sens; regions: PointRegion[] }) {
  const variation = tendance.variation_4_semaines_pct as number;
  const alertes = regions.filter((r) => r.alerte).length;
  const [entier, decimale] = pct(variation).replace("\u202f%", "").split(",");
  const n = regions.length;
  const plusBasse = regions[0];
  const plusHaute = regions[n - 1];
  const description =
    `Variation du prix sur 4 semaines dans ${n} régions : de ${pct(plusBasse.variation)} (${plusBasse.nom}) ` +
    `à ${pct(plusHaute.variation)} (${plusHaute.nom}). Médiane : ${pct(variation)}. ` +
    `${alertes} régions à ${pct(SEUIL_REGIONAL, 0)} ou plus.`;

  return (
    <article className="apparait flex flex-wrap items-center gap-x-14 gap-y-8 rounded-[28px] bg-carte px-6 py-8 shadow-[0_1px_0_var(--filet),0_40px_80px_-48px_var(--ombre)] [--delai:.3s] sm:px-10 sm:py-9">
      <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-[18px]">
        <p className="surtitre">{TITRES[sens]}</p>
        <div className="flex flex-col gap-1.5">
          <h2 className="font-titre text-[clamp(30px,3.4vw,38px)] leading-[1.05] font-[650] tracking-[-0.02em]">
            {tendance.produit_nom}
          </h2>
          <span className="text-sm text-encre-2">
            {tendance.categorie} · {nombre(tendance.prix_median)}&#8239;F/kg en médiane nationale
          </span>
        </div>
        <p
          className={`text-[clamp(64px,6.6vw,96px)] leading-[0.9] font-semibold tracking-[-0.05em] whitespace-nowrap ${COULEUR[sens]}`}
        >
          <span className="ligne-masquee">
            <span className="[--delai:.5s]">
              {entier},{decimale}
              <span className="text-[0.42em] tracking-normal">&#8239;%</span>
            </span>
          </span>
        </p>
        <p className="max-w-[22em] text-[15px] leading-normal text-pretty text-encre-2">
          C&apos;est la variation médiane sur 4 semaines dans les{" "}
          <strong className="font-semibold text-encre">{n} régions</strong> comparables.{" "}
          {phraseAlertes(alertes)}
        </p>
        <Link
          href={`/produits/${tendance.produit}`}
          className="group -mx-3 mt-1 flex items-center justify-between gap-4 rounded-xl border-t border-filet px-3 py-3.5 font-semibold transition-colors hover:bg-voile"
        >
          Voir l&apos;historique et les {n} régions
          <span aria-hidden="true" className="transition-transform duration-[350ms] ease-sortie group-hover:translate-x-1.5">
            →
          </span>
        </Link>
      </div>

      <figure className="m-0 flex min-w-0 flex-[999_1_520px] flex-col gap-3.5">
        <figcaption className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-encre-2">
          <span className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-hausse" aria-hidden="true" />
            Région en alerte : {pct(SEUIL_REGIONAL, 0)} ou plus
          </span>
          <span className="flex items-center gap-2">
            <span className="size-2.5 rounded-full bg-neutre" aria-hidden="true" />
            Sous le seuil
          </span>
          <span>Un point = une région · survol ou flèches pour le détail</span>
        </figcaption>
        <NuageRegions points={regions} mediane={variation} description={description} />
        <TableauDeplie resume={`Voir les ${n} régions en tableau`}>
          <table className="tableau min-w-[420px]">
            <thead>
              <tr>
                <th scope="col">Région</th>
                <th scope="col" className="text-right">
                  Variation sur 4 semaines
                </th>
                <th scope="col" className="text-right">
                  Alerte
                </th>
              </tr>
            </thead>
            <tbody>
              {[...regions].reverse().map((r) => (
                <tr key={r.slug}>
                  <th scope="row">{r.nom}</th>
                  <td className="text-right">{pct(r.variation)}</td>
                  <td className="text-right">{r.alerte ? "Oui" : "Non"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableauDeplie>
      </figure>
    </article>
  );
}
