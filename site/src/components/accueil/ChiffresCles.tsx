import { SEUIL_NATIONAL, SEUIL_REGIONAL } from "@/lib/seuils";
import { nombre } from "@/lib/format";

type Props = {
  hausses: number;
  baisses: number;
  alertes: number;
  comparables: number;
  suivis: number;
};

/** Quatre chiffres, avec leur définition juste en dessous. */
export function ChiffresCles({ hausses, baisses, alertes, comparables, suivis }: Props) {
  const chiffres = [
    { titre: "Hausses nettes", valeur: hausses, note: `+${SEUIL_NATIONAL}\u202f% ou plus en 4 semaines` },
    { titre: "Baisses nettes", valeur: baisses, note: `\u2212${SEUIL_NATIONAL}\u202f% ou plus en 4 semaines` },
    { titre: "Alertes régionales", valeur: alertes, note: `+${SEUIL_REGIONAL}\u202f% dans une région` },
    {
      titre: "Produits comparés",
      valeur: comparables,
      note: `sur ${suivis} relevés cette semaine`,
    },
  ];
  return (
    <dl className="apparait grid grid-cols-2 gap-x-6 gap-y-8 [--delai:.45s] md:grid-cols-4">
      {chiffres.map((c) => (
        <div key={c.titre} className="flex flex-col gap-1.5 border-t-2 border-encre pt-4">
          <dt className="text-[13px] text-encre-2">{c.titre}</dt>
          <dd className="text-[clamp(40px,5vw,52px)] leading-none font-semibold tracking-[-0.03em]">
            {nombre(c.valeur)}
          </dd>
          <dd className="text-xs leading-snug text-encre-3">{c.note}</dd>
        </div>
      ))}
    </dl>
  );
}
