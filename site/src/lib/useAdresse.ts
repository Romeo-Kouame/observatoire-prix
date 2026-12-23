"use client";

import { useSyncExternalStore } from "react";

function abonner(rappel: () => void) {
  // Précédent / suivant du navigateur. replaceState ne déclenche rien : c'est voulu, la page
  // garde alors son propre état.
  window.addEventListener("popstate", rappel);
  return () => window.removeEventListener("popstate", rappel);
}

/**
 * Un paramètre de l'adresse (?regions=, ?q=), lu sans useSearchParams. Sur une page statique,
 * useSearchParams oblige React à redessiner tout le composant dans le navigateur ; ici la page
 * s'hydrate telle que le serveur l'a construite (paramètre vide), puis se met à jour une fois
 * si l'adresse en contient un.
 */
export function useParametre(nom: string) {
  return useSyncExternalStore(
    abonner,
    () => new URLSearchParams(window.location.search).get(nom),
    () => null,
  );
}
