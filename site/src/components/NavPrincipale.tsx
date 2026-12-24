"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";

const LIENS = [
  { href: "/", libelle: "Quoi de neuf" },
  { href: "/produits", libelle: "Produits" },
  { href: "/methode", libelle: "Méthode" },
  { href: "/api", libelle: "API" },
] as const;

function estActif(href: string, chemin: string | null) {
  if (chemin === null) return false;
  // « Quoi de neuf » couvre aussi les semaines passées (/semaines/2026-11-02).
  if (href === "/") return chemin === "/" || chemin.startsWith("/semaines/");
  return chemin === href || chemin.startsWith(`${href}/`);
}

/**
 * Le trait sous le lien de la page en cours glisse vers le lien survolé (ou atteint au clavier),
 * puis revient. Il est déplacé directement dans le DOM, sans état React : un survol ne redessine
 * pas le menu. Le trait bouge par translation et mise à l'échelle (carte graphique, globals.css).
 * Avant que le script ne tourne, le lien actif garde son trait fixe.
 */
function useCurseur(actif: string | null) {
  const cadre = useRef<HTMLDivElement>(null);
  const trait = useRef<HTMLSpanElement>(null);
  const place = useRef(false); // déjà placé une fois : les déplacements suivants glissent

  useLayoutEffect(() => {
    const div = cadre.current;
    const t = trait.current;
    if (!div || !t) return;
    let cible = actif;

    function placer() {
      const a = cible ? div!.querySelector<HTMLAnchorElement>(`a[href="${cible}"]`) : null;
      if (!a) {
        t!.style.opacity = "0";
        return;
      }
      t!.style.transition = place.current ? "" : "none"; // première pose : sans glissement
      t!.style.transform = `translateX(${a.offsetLeft}px) scaleX(${a.offsetWidth / 100})`;
      t!.style.opacity = "1";
      place.current = true;
      div!.classList.add("avec-curseur");
    }
    function vers(e: Event) {
      const a = (e.target as Element).closest<HTMLAnchorElement>("a[href]");
      if (a) {
        cible = a.getAttribute("href");
        placer();
      }
    }
    function retour(e: Event) {
      // focusout vers un autre lien du menu : focusin s'en charge
      if (e instanceof FocusEvent && div!.contains(e.relatedTarget as Node | null)) return;
      cible = actif;
      placer();
    }

    placer();
    const taille = new ResizeObserver(placer);
    taille.observe(div);
    div.addEventListener("pointerover", vers);
    div.addEventListener("focusin", vers);
    div.addEventListener("pointerleave", retour);
    div.addEventListener("focusout", retour);
    return () => {
      taille.disconnect();
      div.removeEventListener("pointerover", vers);
      div.removeEventListener("focusin", vers);
      div.removeEventListener("pointerleave", retour);
      div.removeEventListener("focusout", retour);
    };
  }, [actif]);

  return { cadre, trait };
}

/** Les liens seuls. Sert aussi de repli pendant le prérendu, sans lien actif. */
export function NavLiens({ chemin }: { chemin: string | null }) {
  const actif = LIENS.find(({ href }) => estActif(href, chemin))?.href ?? null;
  const { cadre, trait } = useCurseur(actif);
  return (
    <nav aria-label="Navigation principale" className="-mx-1 overflow-x-auto">
      <div ref={cadre} className="relative">
        <ul className="flex gap-x-7 px-1 text-[15px] font-medium whitespace-nowrap">
          {LIENS.map(({ href, libelle }) => {
            const estLaPage = href === actif;
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={estLaPage ? "page" : undefined}
                  className={
                    estLaPage
                      ? "block py-2 text-encre shadow-[inset_0_-2px_0_var(--encre)]"
                      : "block py-2 text-encre-2 transition-colors hover:text-encre"
                  }
                >
                  {libelle}
                </Link>
              </li>
            );
          })}
        </ul>
        <span ref={trait} aria-hidden="true" className="curseur-nav" />
      </div>
    </nav>
  );
}

/** Lit l'adresse courante pour marquer le lien actif. */
export function NavPrincipale() {
  return <NavLiens chemin={usePathname()} />;
}
