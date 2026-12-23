"use client";

import { useId, useMemo, useState } from "react";
import { dateLongue, nombre } from "@/lib/format";
import { LIBELLE_FORMAT, type DonneesProduit } from "@/lib/donnees-produit";
import { TableauDeplie } from "@/components/accueil/TableauDeplie";
import { COULEUR_PASTILLE, type SerieChoisie } from "./CourbePrix";

/**
 * Toutes les régions pour une semaine, de la moins chère à la plus chère, avec la médiane
 * nationale. Le choix de la semaine ne demande rien au serveur : les prix sont déjà là.
 */
export function BarresRegions({ d, choisies }: { d: DonneesProduit; choisies: SerieChoisie[] }) {
  const id = useId();
  const [i, setI] = useState(d.semaines.length - 1);

  const couleurs = useMemo(() => new Map(choisies.map((r) => [r.slug, r.couleur])), [choisies]);
  const lignes = useMemo(
    () =>
      d.regions
        .flatMap((r) => {
          const p = r.points.find((q) => q[0] === i);
          return p ? [{ slug: r.slug, nom: r.nom, prix: p[1], douteux: p[2] === 1 }] : [];
        })
        .sort((a, b) => a.prix - b.prix || a.nom.localeCompare(b.nom, "fr")),
    [d, i],
  );
  const nat = d.national.find((p) => p.i === i);
  // L'échelle ignore les prix douteux : un prix ×10 écraserait toutes les autres barres.
  const fiables = lignes.filter((l) => !l.douteux).map((l) => l.prix);
  const max = Math.max(...fiables, nat?.prix ?? 0, 1) * 1.08;
  const pos = (v: number) => Math.min(100, (v / max) * 100);
  const semainesDispo = d.semaines.map((s, k) => ({ s, k })).reverse();

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-semaine`} className="text-sm font-semibold">
            Semaine
          </label>
          <select
            id={`${id}-semaine`}
            value={i}
            onChange={(e) => setI(Number(e.target.value))}
            className="h-11 rounded-full border border-axe bg-carte px-4 text-[15px]"
          >
            {semainesDispo.map(({ s, k }) => (
              <option key={s} value={k}>
                {dateLongue(s)}
              </option>
            ))}
          </select>
        </div>
        <p className="text-sm text-encre-2">
          {LIBELLE_FORMAT[d.formats[i]]} · {lignes.length} régions
          {lignes.length > fiables.length ? `, dont ${lignes.length - fiables.length} au prix douteux` : ""}
          {nat ? (
            <>
              {" "}
              · médiane nationale <strong className="font-semibold text-encre">{nombre(nat.prix)}&#8239;F/kg</strong>
            </>
          ) : null}
        </p>
      </div>

      <ul key={i} className="flex flex-col">
        {lignes.map((l, k) => {
          const couleur = couleurs.get(l.slug);
          return (
            <li key={l.slug} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-1.5 sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)_120px]">
              <span className={`col-start-1 row-start-1 flex min-w-0 items-center gap-2 text-sm ${couleur ? "font-semibold" : ""}`}>
                {couleur ? <span className={`size-2.5 flex-none rounded-full ${COULEUR_PASTILLE[couleur]}`} aria-hidden="true" /> : null}
                <span className="truncate">{l.nom}</span>
              </span>
              <span className="relative col-span-2 col-start-1 row-start-2 h-4 sm:col-span-1 sm:col-start-2 sm:row-start-1" aria-hidden="true">
                {nat ? <span className="absolute -inset-y-1.5 w-px bg-encre" style={{ left: `${pos(nat.prix)}%` }} /> : null}
                <span
                  className={`pousse absolute inset-y-0 left-0 rounded-r ${
                    l.douteux ? "border-[1.5px] border-dashed border-encre-3" : couleur ? COULEUR_PASTILLE[couleur] : "bg-neutre"
                  }`}
                  style={{ width: `${pos(l.prix)}%`, ["--delai" as string]: `${k * 25}ms` }}
                />
              </span>
              <span className="col-start-2 row-start-1 text-right text-sm whitespace-nowrap tabular-nums sm:col-start-3">
                {nombre(l.prix)}&#8239;F{l.douteux ? <span className="text-encre-3"> · douteux</span> : null}
              </span>
            </li>
          );
        })}
      </ul>

      <p className="text-[13px] text-encre-2">
        Le trait vertical marque la médiane nationale. Une barre en pointillé est un prix douteux : il est publié
        tel quel par l&apos;OCPV, mais il n&apos;entre pas dans la médiane.
      </p>

      <TableauDeplie resume="Voir cette semaine en tableau">
        <table className="tableau min-w-[420px]">
          <thead>
            <tr>
              <th scope="col">Région</th>
              <th scope="col" className="text-right">Prix (F/kg)</th>
              <th scope="col" className="text-right">Prix douteux</th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l) => (
              <tr key={l.slug}>
                <th scope="row">{l.nom}</th>
                <td className="text-right">{nombre(l.prix)}</td>
                <td className="text-right">{l.douteux ? "Oui" : "Non"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableauDeplie>
    </div>
  );
}
