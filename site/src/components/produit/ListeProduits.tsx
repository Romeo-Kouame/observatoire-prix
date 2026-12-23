"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { cleRecherche, nombre, pct } from "@/lib/format";
import { SEUIL_NATIONAL } from "@/lib/seuils";

export type LigneProduit = { slug: string; nom: string; categorie: string; prix: number | null; variation: number | null };

const COULEUR = (v: number | null) =>
  v === null ? "text-encre-3" : v >= SEUIL_NATIONAL ? "font-semibold text-hausse-texte" : v <= -SEUIL_NATIONAL ? "font-semibold text-baisse-texte" : "text-encre-2";

/** Tous les produits par catégorie, avec un filtre qui reprend la recherche de l'accueil (?q=). */
export function ListeProduits({ liste, qInitial }: { liste: LigneProduit[]; qInitial: string }) {
  const id = useId();
  const [texte, setTexte] = useState(qInitial);

  const groupes = useMemo(() => {
    const q = cleRecherche(texte);
    const retenus = q ? liste.filter((p) => cleRecherche(`${p.nom} ${p.categorie}`).includes(q)) : liste;
    const parCategorie = new Map<string, LigneProduit[]>();
    for (const p of retenus) parCategorie.set(p.categorie, [...(parCategorie.get(p.categorie) ?? []), p]);
    return [...parCategorie.entries()];
  }, [texte, liste]);
  const nb = groupes.reduce((n, [, ps]) => n + ps.length, 0);

  function changer(valeur: string) {
    setTexte(valeur);
    // Garde le filtre dans l'adresse sans recharger : la page reste statique.
    const url = new URL(window.location.href);
    if (valeur.trim()) url.searchParams.set("q", valeur.trim());
    else url.searchParams.delete("q");
    window.history.replaceState(null, "", url);
  }

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2.5 md:max-w-[480px]">
        <label htmlFor={`${id}-filtre`} className="text-sm font-semibold">
          Filtrer les produits
        </label>
        <input
          id={`${id}-filtre`}
          type="search"
          autoComplete="off"
          spellCheck={false}
          placeholder="Ex. : tomate, poisson"
          value={texte}
          onChange={(e) => changer(e.target.value)}
          aria-describedby={`${id}-compte`}
          className="h-[50px] w-full rounded-full border border-axe bg-carte px-[18px] text-base text-encre placeholder:text-encre-3"
        />
        <p id={`${id}-compte`} aria-live="polite" className="min-h-5 text-sm text-encre-2">
          {texte.trim()
            ? nb
              ? `${nb} ${nb > 1 ? "produits correspondent" : "produit correspond"} à « ${texte.trim()} ».`
              : `Aucun produit suivi ne correspond à « ${texte.trim()} ».`
            : `${liste.length} produits suivis.`}
        </p>
      </div>

      {nb === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-3xl border border-filet p-7">
          <p className="max-w-[40em] text-[15px] leading-relaxed text-encre-2">
            L&apos;OCPV publie les prix d&apos;une quarantaine de produits vivriers. Essayez un autre mot, ou parcourez la liste
            complète.
          </p>
          <button
            type="button"
            onClick={() => changer("")}
            className="flex h-12 items-center rounded-full border border-axe px-[22px] font-semibold transition-colors hover:bg-voile"
          >
            Voir tous les produits
          </button>
        </div>
      ) : (
        <div className="grid gap-x-10 gap-y-12 md:grid-cols-2">
          {groupes.map(([categorie, produits]) => (
            <section key={categorie} aria-labelledby={`${id}-${cleRecherche(categorie).replace(/\W+/g, "-")}`}>
              <h2
                id={`${id}-${cleRecherche(categorie).replace(/\W+/g, "-")}`}
                className="border-b-2 border-encre pb-2 font-titre text-xl font-[650] tracking-[-0.01em]"
              >
                {categorie}
              </h2>
              <ul>
                {produits.map((p) => (
                  <li key={p.slug} className="border-b border-filet">
                    <Link
                      href={`/produits/${p.slug}`}
                      className="grid min-h-12 grid-cols-[1fr_auto_auto] items-center gap-x-4 px-1 py-2 transition-colors hover:bg-voile"
                    >
                      <span className="font-medium">{p.nom}</span>
                      <span className="text-sm whitespace-nowrap text-encre-2 tabular-nums">
                        {p.prix === null ? "—" : `${nombre(p.prix)}\u202fF/kg`}
                      </span>
                      <span className={`w-[4.5em] text-right text-sm whitespace-nowrap tabular-nums ${COULEUR(p.variation)}`}>
                        {p.variation === null ? "—" : pct(p.variation)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

/** Lit ?q= dans l'adresse : à placer sous un Suspense, la page restant statique. */
export function ListeAvecAdresse({ liste }: { liste: LigneProduit[] }) {
  // Valeur de départ seulement : le filtre réécrit ensuite l'adresse lui-même.
  return <ListeProduits liste={liste} qInitial={useSearchParams().get("q") ?? ""} />;
}
