"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Largeur réelle d'un élément, suivie quand la fenêtre change. Les graphiques sont dessinés à
 * cette largeur : le texte garde sa taille sur téléphone au lieu d'être réduit comme une image.
 * Avant l'hydratation, on suppose la largeur d'un écran d'ordinateur.
 */
export function useLargeur<T extends HTMLElement>(defaut = 1100) {
  const ref = useRef<T>(null);
  const [largeur, setLargeur] = useState(defaut);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observateur = new ResizeObserver(([entree]) => setLargeur(Math.round(entree.contentRect.width)));
    observateur.observe(element);
    return () => observateur.disconnect();
  }, []);
  return [ref, largeur] as const;
}
