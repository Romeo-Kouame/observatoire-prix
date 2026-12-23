"use client";

import { useEffect, useState, type MouseEvent, type ReactNode } from "react";

// Dernier lien de semaine cliqué (« ← 26 octobre », « 30 novembre → »).
const clic: { lien: HTMLAnchorElement | null } = { lien: null };

/**
 * Enveloppe d'une semaine. Quand on passe d'une semaine à l'autre, le contenu glisse
 * (TransitionPage) : la nouvelle semaine ne rejoue donc pas son entrée (titre qui monte,
 * chiffres en fondu, graphiques qui se dessinent). Deux mouvements pour un clic, c'est un de trop.
 *
 * L'entrée n'est coupée que si la nouvelle semaine s'affiche pendant que le lien cliqué est
 * encore à l'écran, donc dans le même glissement. Si elle arrive plus tard (page pas encore
 * chargée), c'est un squelette qui a glissé, et l'entrée se joue normalement.
 */
export function EntreeSemaine({ children }: { children: ReactNode }) {
  const [sansEntree] = useState(() => clic.lien?.checkVisibility() ?? false);
  useEffect(() => {
    clic.lien = null;
  }, []);

  function auClic(e: MouseEvent) {
    // Ctrl-clic et autres : la semaine s'ouvre dans un nouvel onglet, rien ne glisse ici.
    const modifie = e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
    clic.lien = modifie ? null : (e.target as Element).closest<HTMLAnchorElement>("a[data-lien-semaine]");
  }

  return (
    <div className={sansEntree ? "sans-entree-page" : undefined} onClickCapture={auClic}>
      {children}
    </div>
  );
}
