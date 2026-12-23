"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

/**
 * Lien vers la page d'un produit, préchargée en entier seulement quand le lecteur montre son
 * intention d'y aller : souris dessus, doigt posé ou focus clavier.
 *
 * Par défaut, Next ne précharge que l'ossature de la page (~3 Ko par lien) ; l'historique du
 * produit arrive après le clic. Précharger toutes les pages en entier coûterait ~26 Ko par
 * lien, soit ~800 Ko en parcourant l'accueil : trop pour un forfait mobile. Une fois la page
 * complète en mémoire, elle s'affiche d'un bloc, ce qui permet au nom cliqué de devenir le
 * titre de la page (TitreEnVol.tsx). Motif tiré de la documentation de Next 16 (« hover-
 * triggered prefetch »).
 */
export function LienProduit({ slug, className, children }: { slug: string; className?: string; children: ReactNode }) {
  const [intention, setIntention] = useState(false);
  const montrer = () => setIntention(true);
  return (
    <Link
      href={`/produits/${slug}`}
      prefetch={intention ? true : "auto"}
      onMouseEnter={montrer}
      onTouchStart={montrer}
      onFocus={montrer}
      className={className}
    >
      {children}
    </Link>
  );
}
