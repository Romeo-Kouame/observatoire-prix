import { LienProduit } from "@/components/LienProduit";
import type { Tendance } from "@/lib/api";
import { nombre, pct } from "@/lib/format";
import { MIN_REGIONS, SEUIL_NATIONAL } from "@/lib/seuils";
import { sensDe } from "@/lib/accueil";
import { TableauDeplie } from "./TableauDeplie";

const BARRE = { hausse: "bg-hausse", baisse: "bg-baisse", neutre: "bg-neutre" } as const;
const TEXTE = { hausse: "text-hausse-texte font-semibold", baisse: "text-baisse-texte font-semibold", neutre: "text-encre-2" } as const;

/** Barres divergentes autour de zéro, avec les seuils de ±15 %, puis les non comparables. */
export function TousLesProduits({ comparables, nonComparables }: { comparables: Tendance[]; nonComparables: Tendance[] }) {
  const vs = comparables.map((t) => t.variation_4_semaines_pct as number);
  // Domaine arrondi à 5 points, qui contient toujours les deux seuils.
  const bas = Math.min(-SEUIL_NATIONAL - 5, Math.floor((Math.min(...vs) - 2) / 5) * 5);
  const haut = Math.max(SEUIL_NATIONAL + 5, Math.ceil((Math.max(...vs) + 2) / 5) * 5);
  const pos = (v: number) => ((v - bas) / (haut - bas)) * 100;
  const zero = pos(0);

  return (
    <div className="flex flex-wrap items-start gap-6">
      <div className="min-w-0 flex-[999_1_620px] rounded-3xl bg-carte px-3 py-6 sm:px-5">
        <div className="ligne-barre px-3 pb-2 text-xs text-encre-3" aria-hidden="true">
          <span className="n" />
          <span className="b relative h-4">
            {[-SEUIL_NATIONAL, 0, SEUIL_NATIONAL].map((v) => (
              <span key={v} className="absolute -translate-x-1/2" style={{ left: `${pos(v)}%` }}>
                {v === 0 ? "0" : pct(v, 0)}
              </span>
            ))}
          </span>
          <span className="v" />
        </div>
        <ul>
          {comparables.map((t) => {
            const v = t.variation_4_semaines_pct as number;
            const sens = sensDe(v);
            const largeur = Math.abs(pos(v) - zero);
            return (
              <li key={t.produit}>
                <LienProduit
                  slug={t.produit}
                  className="ligne-barre min-h-[30px] rounded-lg px-3 transition-colors hover:bg-voile max-sm:gap-y-1 max-sm:py-2"
                >
                  <span data-nom-produit className={`n justify-self-start text-sm leading-tight ${sens === "neutre" ? "" : "font-semibold"}`}>{t.produit_nom}</span>
                  <span className="b relative h-[30px] max-sm:h-4" aria-hidden="true">
                    <span className="absolute inset-y-0 w-px bg-axe" style={{ left: `${zero}%` }} />
                    <span className="absolute inset-y-0 border-l-[1.5px] border-dashed border-encre-3" style={{ left: `${pos(-SEUIL_NATIONAL)}%` }} />
                    <span className="absolute inset-y-0 border-l-[1.5px] border-dashed border-encre-3" style={{ left: `${pos(SEUIL_NATIONAL)}%` }} />
                    <span
                      className={`pousse-au-defilement absolute top-[9px] h-3 max-sm:top-0.5 max-sm:h-2.5 ${BARRE[sens]} ${v >= 0 ? "rounded-r" : "rounded-l [--origine:right]"}`}
                      style={{ left: `${v >= 0 ? zero : zero - largeur}%`, width: `${largeur}%` }}
                    />
                  </span>
                  <span className={`v text-right text-sm tabular-nums ${TEXTE[sens]}`}>{pct(v)}</span>
                </LienProduit>
              </li>
            );
          })}
        </ul>
        <TableauDeplie resume="Voir les chiffres en tableau">
          <table className="tableau min-w-[640px]">
            <thead>
              <tr>
                <th scope="col">Produit</th>
                <th scope="col">Catégorie</th>
                <th scope="col" className="text-right">Variation</th>
                <th scope="col" className="text-right">Prix médian</th>
                <th scope="col" className="text-right">Régions comparables</th>
                <th scope="col" className="text-right">Alertes régionales</th>
              </tr>
            </thead>
            <tbody>
              {comparables.map((t) => (
                <tr key={t.produit}>
                  <th scope="row">{t.produit_nom}</th>
                  <td>{t.categorie}</td>
                  <td className="text-right">{pct(t.variation_4_semaines_pct as number)}</td>
                  <td className="text-right">{nombre(t.prix_median)}&#8239;F</td>
                  <td className="text-right">{t.nb_regions_comparables}</td>
                  <td className="text-right">{t.nb_alertes_regionales}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableauDeplie>
      </div>

      {nonComparables.length ? (
        <aside aria-labelledby="non-comparables" className="flex flex-[1_1_260px] flex-col gap-3.5 rounded-3xl border border-filet p-7">
          <h3 id="non-comparables" className="font-titre text-[22px] font-[650] tracking-[-0.01em]">
            Pas comparables cette semaine
          </h3>
          <p className="text-sm leading-[1.55] text-pretty text-encre-2">
            Moins de {MIN_REGIONS} régions ont un prix fiable cette semaine et il y a 4 semaines. Plutôt
            que de deviner une variation, on n&apos;en calcule pas.
          </p>
          <ul className="text-sm">
            {nonComparables.map((t) => (
              <li key={t.produit} className="border-t border-filet">
                <LienProduit slug={t.produit} className="flex min-h-11 items-center justify-between gap-3 hover:text-encre-2">
                  <span data-nom-produit>{t.produit_nom}</span>
                  <span className="text-xs whitespace-nowrap text-encre-3 tabular-nums">
                    {t.nb_regions_comparables} {t.nb_regions_comparables > 1 ? "régions" : "région"}
                  </span>
                </LienProduit>
              </li>
            ))}
          </ul>
        </aside>
      ) : null}
    </div>
  );
}
