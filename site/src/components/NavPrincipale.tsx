"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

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

/** Les liens seuls. Sert aussi de repli pendant le prérendu, sans lien actif. */
export function NavLiens({ chemin }: { chemin: string | null }) {
  return (
    <nav aria-label="Navigation principale" className="-mx-1 overflow-x-auto">
      <ul className="flex gap-x-7 px-1 text-[15px] font-medium whitespace-nowrap">
        {LIENS.map(({ href, libelle }) => {
          const actif = estActif(href, chemin);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={actif ? "page" : undefined}
                className={
                  actif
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
    </nav>
  );
}

/** Lit l'adresse courante pour marquer le lien actif. */
export function NavPrincipale() {
  return <NavLiens chemin={usePathname()} />;
}
