"use client";

import { useSearchParams } from "next/navigation";
import { useId, useMemo, useState, type ReactNode } from "react";
import { MAX_REGIONS, type DonneesProduit } from "@/lib/donnees-produit";
import { BarresRegions } from "./BarresRegions";
import { COULEUR_PASTILLE, CourbePrix, type SerieChoisie } from "./CourbePrix";

type Choix = { slug: string; couleur: 1 | 2 | 3 };

const TITRE_SECTION = "font-titre text-[clamp(30px,3.6vw,40px)] leading-none font-bold tracking-[-0.03em]";

/** Lit ?regions=a,b dans l'adresse : seules les régions connues sont gardées, trois au plus. */
function lireChoix(d: DonneesProduit, valeur: string | null): Choix[] {
  const connues = new Set(d.regions.map((r) => r.slug));
  return [...new Set((valeur ?? "").split(",").filter((s) => connues.has(s)))]
    .slice(0, MAX_REGIONS)
    .map((slug, k) => ({ slug, couleur: (k + 1) as Choix["couleur"] }));
}

/**
 * La courbe et les barres par région, avec les régions choisies par le lecteur. Le choix est
 * écrit dans l'adresse pour pouvoir partager la vue, sans recharger ni reconstruire la page.
 * Une région garde sa couleur quand on en retire une autre.
 */
export function ExplorateurPrix({ d, regionsUrl, note, tableau }: { d: DonneesProduit; regionsUrl: string | null; note: ReactNode; tableau: ReactNode }) {
  const id = useId();
  const [choix, setChoix] = useState<Choix[]>(() => lireChoix(d, regionsUrl));

  function changer(liste: Choix[]) {
    setChoix(liste);
    const adresse = new URL(window.location.href);
    if (liste.length) adresse.searchParams.set("regions", liste.map((c) => c.slug).join(","));
    else adresse.searchParams.delete("regions");
    window.history.replaceState(null, "", adresse);
  }

  function ajouter(slug: string) {
    if (!slug || choix.length >= MAX_REGIONS) return;
    const prises = new Set(choix.map((c) => c.couleur));
    const couleur = ([1, 2, 3] as const).find((c) => !prises.has(c)) ?? 1;
    changer([...choix, { slug, couleur }]);
  }

  const choisies: SerieChoisie[] = useMemo(
    () =>
      choix.flatMap((c) => {
        const r = d.regions.find((x) => x.slug === c.slug);
        return r ? [{ ...r, couleur: c.couleur }] : [];
      }),
    [choix, d],
  );
  const libres = d.regions.filter((r) => !choix.some((c) => c.slug === r.slug));
  const plein = choix.length >= MAX_REGIONS;

  return (
    <>
      <section aria-labelledby="evolution" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <div className="flex flex-col gap-1.5">
            <p className="surtitre">Semaine après semaine</p>
            <h2 id="evolution" className={TITRE_SECTION}>
              Évolution du prix
            </h2>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-region`} className="text-sm font-semibold">
              Comparer avec une région
            </label>
            <select
              id={`${id}-region`}
              value=""
              disabled={plein}
              aria-describedby={plein ? `${id}-plein` : undefined}
              onChange={(e) => ajouter(e.target.value)}
              className="h-11 min-w-[260px] rounded-full border border-axe bg-carte px-4 text-[15px] disabled:opacity-60"
            >
              <option value="">{plein ? "Trois régions au plus" : "Choisir une région…"}</option>
              {libres.map((r) => (
                <option key={r.slug} value={r.slug}>
                  {r.nom}
                </option>
              ))}
            </select>
            {plein ? (
              <span id={`${id}-plein`} className="text-xs text-encre-2">
                Retirez une région pour en ajouter une autre.
              </span>
            ) : null}
          </div>
        </div>

        <ul className="flex min-h-9 flex-wrap items-center gap-2 text-sm" aria-label="Courbes affichées">
          <li className="flex items-center gap-2 rounded-full border border-filet px-3.5 py-1.5">
            <span aria-hidden="true" className={`h-0.5 w-4 rounded ${choisies.length ? "bg-neutre" : "bg-encre"}`} />
            Médiane nationale
          </li>
          {choisies.map((r) => (
            <li key={r.slug} className="flex items-center gap-2 rounded-full border border-filet py-1 pr-1 pl-3.5">
              <span aria-hidden="true" className={`h-0.5 w-4 rounded ${COULEUR_PASTILLE[r.couleur]}`} />
              {r.nom}
              <button
                type="button"
                onClick={() => changer(choix.filter((c) => c.slug !== r.slug))}
                aria-label={`Retirer ${r.nom}`}
                className="flex size-7 items-center justify-center rounded-full text-encre-2 transition-colors hover:bg-voile hover:text-encre"
              >
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
          {choisies.some((r) => r.points.some((p) => p[2])) ? (
            <li className="flex items-center gap-2 px-2 text-encre-2">
              <span aria-hidden="true" className="size-2.5 rounded-full border-[1.5px] border-encre-2" />
              Prix douteux
            </li>
          ) : null}
        </ul>

        <div className="rounded-3xl bg-carte px-3 pt-5 pb-4 sm:px-6 sm:pt-7">
          <CourbePrix d={d} choisies={choisies} />
          <div className="px-2 pt-2 sm:px-0">{tableau}</div>
        </div>
        {note}
      </section>

      <section aria-labelledby="par-region" className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <p className="surtitre">D&apos;une région à l&apos;autre</p>
          <h2 id="par-region" className={TITRE_SECTION}>
            Par région, une semaine
          </h2>
        </div>
        <div className="rounded-3xl bg-carte px-5 py-6 sm:px-8 sm:py-7">
          <BarresRegions d={d} choisies={choisies} />
        </div>
      </section>
    </>
  );
}

/** Même composant, avec les régions lues dans l'adresse (à placer dans un Suspense). */
export function ExplorateurAvecAdresse(props: { d: DonneesProduit; note: ReactNode; tableau: ReactNode }) {
  const parametres = useSearchParams();
  return <ExplorateurPrix {...props} regionsUrl={parametres.get("regions")} />;
}
