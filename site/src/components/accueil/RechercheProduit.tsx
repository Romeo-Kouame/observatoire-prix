"use client";

import { useRouter } from "next/navigation";
import { useId, useMemo, useState, type FormEvent, type KeyboardEvent } from "react";
import type { ProduitRecherche } from "@/lib/seuils";
import { cleRecherche } from "@/lib/format";

const MAX_SUGGESTIONS = 8;

/**
 * Champ « Suivre un produit » : liste de suggestions pendant la frappe (motif combobox de
 * l'ARIA), flèches pour choisir, Entrée pour ouvrir la page du produit.
 */
export function RechercheProduit({ produits }: { produits: ProduitRecherche[] }) {
  const router = useRouter();
  const id = useId();
  const [texte, setTexte] = useState("");
  const [ouvert, setOuvert] = useState(false);
  const [actif, setActif] = useState(-1);
  const [message, setMessage] = useState("");

  const index = useMemo(() => produits.map((p) => ({ ...p, cle: cleRecherche(p.nom) })), [produits]);
  const suggestions = useMemo(() => {
    const q = cleRecherche(texte);
    if (!q) return [];
    // Les noms qui commencent par le texte tapé passent devant.
    return index
      .filter((p) => p.cle.includes(q))
      .sort((a, b) => Number(!a.cle.startsWith(q)) - Number(!b.cle.startsWith(q)))
      .slice(0, MAX_SUGGESTIONS);
  }, [texte, index]);

  const listeVisible = ouvert && suggestions.length > 0;
  const idListe = `${id}-liste`;
  const idOption = (i: number) => `${id}-option-${i}`;

  function ouvrir(slug: string) {
    setOuvert(false);
    router.push(`/produits/${slug}`);
  }

  function valider(e: FormEvent) {
    e.preventDefault();
    const q = cleRecherche(texte);
    if (!q) {
      setMessage("Tapez le nom d'un produit, par exemple « tomate ».");
      return;
    }
    const choix =
      suggestions[actif] ??
      suggestions.find((p) => p.cle === q) ??
      (suggestions.length === 1 ? suggestions[0] : undefined);
    if (choix) return ouvrir(choix.slug);
    if (suggestions.length > 1) {
      setOuvert(true);
      setActif(0);
      setMessage(`${suggestions.length} produits correspondent : choisissez-en un.`);
      return;
    }
    // Rien ne correspond : la liste complète, filtrée sur le même mot, propose d'autres pistes.
    setOuvert(false);
    router.push(`/produits?q=${encodeURIComponent(texte.trim())}`);
  }

  function clavier(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!suggestions.length) return;
      setOuvert(true);
      const sens = e.key === "ArrowDown" ? 1 : -1;
      setActif((a) => (a + sens + suggestions.length) % suggestions.length);
    } else if (e.key === "Escape") {
      setOuvert(false);
      setActif(-1);
    }
  }

  return (
    <form role="search" onSubmit={valider} className="flex flex-col gap-2.5">
      <label htmlFor={`${id}-champ`} className="text-sm font-semibold">
        Suivre un produit
      </label>
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-0 flex-[1_1_200px]">
          <input
            id={`${id}-champ`}
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={listeVisible}
            aria-controls={idListe}
            aria-activedescendant={listeVisible && actif >= 0 ? idOption(actif) : undefined}
            aria-describedby={`${id}-message`}
            autoComplete="off"
            spellCheck={false}
            placeholder="Ex. : tomate, igname"
            value={texte}
            onChange={(e) => {
              setTexte(e.target.value);
              setOuvert(true);
              setActif(-1);
              setMessage("");
            }}
            onKeyDown={clavier}
            onFocus={() => setOuvert(true)}
            onBlur={() => setOuvert(false)}
            className="h-[50px] w-full rounded-full border border-axe bg-carte px-[18px] text-base text-encre placeholder:text-encre-3"
          />
          <ul
            id={idListe}
            role="listbox"
            aria-label="Produits suivis"
            hidden={!listeVisible}
            className="absolute left-0 top-[calc(100%+6px)] z-20 max-h-80 w-[max(100%,min(360px,calc(100vw-40px)))] overflow-auto rounded-2xl border border-filet bg-carte p-1.5 shadow-[0_24px_48px_-24px_var(--ombre)]"
          >
            {suggestions.map((p, i) => (
              <li
                key={p.slug}
                id={idOption(i)}
                role="option"
                aria-selected={i === actif}
                // mousedown plutôt que click : le champ ne perd pas le focus avant le choix.
                onMouseDown={(e) => {
                  e.preventDefault();
                  ouvrir(p.slug);
                }}
                onMouseEnter={() => setActif(i)}
                className={`flex cursor-pointer items-baseline justify-between gap-4 rounded-xl px-3.5 py-2.5 ${i === actif ? "bg-voile" : ""}`}
              >
                <span className="font-medium">{p.nom}</span>
                <span className="text-xs text-encre-3">{p.categorie}</span>
              </li>
            ))}
          </ul>
        </div>
        <button
          type="submit"
          className="flex h-[50px] items-center rounded-full bg-encre px-6 font-semibold whitespace-nowrap text-carte transition-opacity hover:opacity-85"
        >
          Voir l&apos;historique
        </button>
      </div>
      <p id={`${id}-message`} aria-live="polite" className="min-h-5 text-sm text-encre-2">
        {message}
      </p>
    </form>
  );
}
