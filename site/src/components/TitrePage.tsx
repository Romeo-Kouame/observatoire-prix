import type { ReactNode } from "react";

/** En-tête commun des pages de texte : surtitre, titre qui monte derrière un masque, chapô. */
export function TitrePage({ surtitre, titre, children }: { surtitre: string; titre: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-5 pt-14 pb-4 sm:pt-20">
      <p className="surtitre apparait">{surtitre}</p>
      <h1 className="font-titre text-[clamp(44px,6vw,80px)] leading-[0.98] font-bold tracking-[-0.035em] text-balance">
        <span className="ligne-masquee">
          <span>{titre}</span>
        </span>
      </h1>
      {children ? (
        <div className="apparait max-w-[38em] text-xl leading-normal text-pretty text-encre-2 [--delai:.2s]">
          {children}
        </div>
      ) : null}
    </div>
  );
}
