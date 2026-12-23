"use client";

import Link from "next/link";
import { useState } from "react";

const PORTAIL_URL = "https://www.economie-ivoirienne.ci/info-prix.html";

/**
 * Erreur imprévue pendant l'affichage d'une page, le plus souvent l'API qui ne répond pas.
 * Les pages déjà construites restent servies depuis le cache : ce message n'apparaît que pour
 * une page jamais construite. Aucun détail technique n'est montré au lecteur.
 */
export default function Erreur({ retry }: { error: unknown; retry: () => void }) {
  const [envoye, setEnvoye] = useState(false);
  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-5 pt-20 pb-28 sm:px-8">
      <p className="surtitre">Données indisponibles</p>
      <h1 className="font-titre text-[clamp(40px,5.4vw,72px)] leading-[0.98] font-bold tracking-[-0.035em] text-balance">
        Les prix ne répondent pas pour le moment
      </h1>
      <p className="max-w-[36em] text-xl leading-normal text-pretty text-encre-2">
        Notre serveur de données ne répond pas. Réessayez dans quelques minutes. En attendant, les
        bulletins d&apos;origine restent consultables sur le portail de l&apos;OCPV.
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={envoye}
          onClick={() => {
            setEnvoye(true);
            retry();
            // Si le nouvel essai échoue aussi, le bouton redevient utilisable.
            setTimeout(() => setEnvoye(false), 3000);
          }}
          className="flex h-12 items-center rounded-full bg-encre px-6 font-semibold text-carte transition-opacity hover:opacity-85 disabled:opacity-60"
        >
          {envoye ? "Nouvel essai…" : "Réessayer"}
        </button>
        <a href={PORTAIL_URL} className="flex h-12 items-center rounded-full border border-axe px-6 font-semibold transition-colors hover:bg-voile">
          Bulletins de l&apos;OCPV
        </a>
        <Link href="/methode" className="flex h-12 items-center px-2 font-medium text-encre-2 hover:text-encre">
          Méthode et sources
        </Link>
      </div>
    </div>
  );
}
