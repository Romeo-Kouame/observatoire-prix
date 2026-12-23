"use client";

/**
 * Bascule clair / sombre. Le choix est gardé dans localStorage (pas de cookie) et
 * appliqué avant le premier affichage par le script du layout. Les icônes sont
 * choisies en CSS : aucun état React, donc aucun écart d'hydratation.
 */
export function BoutonTheme() {
  function basculer() {
    const racine = document.documentElement;
    const actuel =
      racine.dataset.theme ??
      (window.matchMedia("(prefers-color-scheme: dark)").matches ? "sombre" : "clair");
    const suivant = actuel === "sombre" ? "clair" : "sombre";
    racine.dataset.theme = suivant;
    try {
      localStorage.setItem("theme", suivant);
    } catch {
      // Navigation privée stricte : le choix vaut pour la page seulement.
    }
  }

  return (
    <button
      type="button"
      onClick={basculer}
      aria-label="Changer de thème (clair ou sombre)"
      title="Changer de thème"
      className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-filet text-encre transition-colors hover:bg-voile"
    >
      <svg className="icone-lune" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
      <svg className="icone-soleil" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    </button>
  );
}
