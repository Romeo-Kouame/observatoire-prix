"use client";

/**
 * Bascule clair / sombre. Le choix est gardé dans localStorage (pas de cookie) et
 * appliqué avant le premier affichage par le script du layout. L'icône est choisie en CSS :
 * aucun état React, donc aucun écart d'hydratation.
 *
 * Le nouveau thème s'étend en cercle depuis le bouton (API View Transitions, type « theme »,
 * globals.css). Sans cette API, ou avec « Réduire les animations », il s'applique d'un coup.
 */
function appliquer() {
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

// Les types de transition (startViewTransition({ types })) datent de Chrome 125 et Safari 18.2.
const avecTypes = () =>
  typeof ViewTransition !== "undefined" &&
  "types" in ViewTransition.prototype &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function BoutonTheme() {
  function basculer(e: React.MouseEvent<HTMLButtonElement>) {
    if (!avecTypes()) return appliquer();
    // Centre du cercle : le bouton ; rayon : jusqu'au coin le plus éloigné de l'écran.
    const b = e.currentTarget.getBoundingClientRect();
    const x = b.left + b.width / 2;
    const y = b.top + b.height / 2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const style = document.documentElement.style;
    style.setProperty("--theme-x", `${x}px`);
    style.setProperty("--theme-y", `${y}px`);
    style.setProperty("--theme-r", `${r}px`);
    document.startViewTransition({ update: appliquer, types: ["theme"] });
  }

  return (
    <button
      type="button"
      onClick={basculer}
      aria-label="Changer de thème (clair ou sombre)"
      title="Changer de thème"
      className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-filet text-encre transition-colors hover:bg-voile"
    >
      {/* « L'éclipse » : en clair, un croissant de lune (l'ombre croque le disque) ; en sombre,
          un petit soleil (l'ombre s'écarte, les rayons sortent en tournant). */}
      <svg className="eclipse" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
        <mask id="eclipse-ombre">
          <rect width="24" height="24" fill="white" />
          <circle className="eclipse__ombre" cx="16.8" cy="7.2" r="7.4" fill="black" />
        </mask>
        <circle className="eclipse__astre" cx="12" cy="12" r="8.6" fill="currentColor" mask="url(#eclipse-ombre)" />
        <g className="eclipse__rayons" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
          <path d="M12 1.8v2.4M12 19.8v2.4M1.8 12h2.4M19.8 12h2.4M4.8 4.8l1.7 1.7M17.5 17.5l1.7 1.7M4.8 19.2l1.7-1.7M17.5 6.5l1.7-1.7" />
        </g>
      </svg>
    </button>
  );
}
