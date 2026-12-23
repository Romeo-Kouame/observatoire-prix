"use client";

import { useEffect, useState } from "react";

/**
 * Le nom du produit cliqué dans une liste devient le titre de sa page : le navigateur le fait
 * glisser et grandir de sa place dans la liste jusqu'au titre (View Transitions).
 *
 * Deux éléments ne peuvent pas porter le même nom de transition à l'écran, sinon le navigateur
 * annule tout. Or un produit apparaît plusieurs fois sur l'accueil. On ne nomme donc que le nom
 * du lien cliqué, au moment du clic, et le titre de la page d'arrivée seulement quand on arrive
 * par ce clic.
 */
const NOM = "titre-produit";
const NOMS = "[data-nom-produit]";

// Produit dont le nom est « en vol » : noté au clic, lu par le titre de la page d'arrivée.
const vol: { slug: string | null } = { slug: null };

/** Écoute les clics de toute la page ; à placer une fois, dans le layout. */
export function SuiviTitreEnVol() {
  useEffect(() => {
    function auClic(e: MouseEvent) {
      // Un nom resté d'un clic précédent ferait un doublon : on repart de zéro à chaque clic.
      for (const el of document.querySelectorAll<HTMLElement>(NOMS)) el.style.viewTransitionName = "";
      vol.slug = null;
      if (!("startViewTransition" in document)) return; // navigateur sans View Transitions
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // nouvel onglet
      const lien = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href^="/produits/"]');
      const nom = lien?.querySelector<HTMLElement>(NOMS);
      if (!lien || !nom) return;
      nom.style.viewTransitionName = NOM;
      vol.slug = lien.pathname.split("/")[2] ?? null;
    }
    // Phase de capture : avant le clic de <Link>, donc avant le début de la navigation.
    document.addEventListener("click", auClic, true);
    return () => document.removeEventListener("click", auClic, true);
  }, []);
  return null;
}

/** Le nom cliqué est-il encore à l'écran ? Oui tant que l'ancienne page n'a pas été remplacée. */
function nomCliqueVisible() {
  return [...document.querySelectorAll<HTMLElement>(NOMS)].some(
    (el) => el.style.viewTransitionName === NOM && el.checkVisibility(),
  );
}

/**
 * Titre de la page produit. Il monte d'ordinaire depuis un masque (ligne-masquee) ; quand on
 * arrive par le nom en vol, c'est ce nom qui devient le titre, donc pas de seconde entrée.
 *
 * Le nom ne peut devenir le titre que si le titre est rendu en même temps que le changement de
 * page, ancienne page encore à l'écran : c'est le cas quand la page était préchargée en entier
 * (LienProduit.tsx). Sinon la page arrive en deux temps (ossature, puis contenu) : le nom
 * cliqué s'efface avec l'ancienne page et le titre garde son entrée habituelle.
 */
export function TitreProduit({ slug, nom }: { slug: string; nom: string }) {
  // Lu une fois, au montage. Au chargement direct de la page, vol.slug est vide : même rendu
  // côté navigateur et côté serveur.
  const [enVol] = useState(() => vol.slug === slug && nomCliqueVisible());
  useEffect(() => {
    if (vol.slug === slug) vol.slug = null;
  }, [slug]);
  return (
    <span className={`ligne-masquee${enVol ? " sans-entree" : ""}`}>
      <span>
        <span data-nom-produit className="inline-block" style={enVol ? { viewTransitionName: NOM } : undefined}>
          {nom}
        </span>
      </span>
    </span>
  );
}
