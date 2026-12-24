"use client";

import { useEffect } from "react";

const MARGE = 8; // px de défilement avant de changer d'avis : un tremblement ne fait rien bouger

/**
 * L'en-tête reste collé en haut, se replie quand on descend et revient dès qu'on remonte
 * (globals.css, « En-tête repliable »). Sur téléphone, il libère ainsi ses 110 px pour la
 * lecture sans obliger à remonter tout en haut pour changer de page. Il ne se replie jamais
 * quand le clavier y est (:focus-within dans le CSS), ni près du haut de la page.
 */
export function RepliEnTete() {
  useEffect(() => {
    const entete = document.querySelector<HTMLElement>("header.en-tete");
    if (!entete) return;
    let dernier = window.scrollY;
    let attente = 0;

    function regarder() {
      attente = 0;
      const y = window.scrollY;
      if (y < entete!.offsetHeight) entete!.removeAttribute("data-replie");
      else if (y > dernier + MARGE) entete!.setAttribute("data-replie", "");
      else if (y < dernier - MARGE) entete!.removeAttribute("data-replie");
      else return; // trop peu bougé : on garde la référence
      dernier = y;
    }
    function auDefilement() {
      if (!attente) attente = requestAnimationFrame(regarder);
    }

    window.addEventListener("scroll", auDefilement, { passive: true });
    return () => {
      window.removeEventListener("scroll", auDefilement);
      cancelAnimationFrame(attente);
    };
  }, []);
  return null;
}
