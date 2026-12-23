// Images de partage (Open Graph) : le cadre commun et les polices. Rendu par next/og côté
// serveur, au build puis à chaque régénération de la page.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";
import type { ReactNode } from "react";

export const TAILLE = { width: 1200, height: 630 };

/** Couleurs du thème clair (globals.css) : next/og ne lit pas les variables CSS. */
export const C = {
  papier: "#f3f0e8",
  carte: "#fbfaf7",
  encre: "#18170f",
  encre2: "#5d594e",
  encre3: "#6f6a5e",
  filet: "#e4dfd3",
  voile: "#ede9df",
  hausse: "#ec4647",
  hausseTexte: "#b42a21",
  baisseTexte: "#1f5fb8",
};

/** Fichiers des polices, lus une fois puis gardés en cache. */
async function lirePolices() {
  // Mis en cache : sans cela, la lecture du disque rendrait l'image dynamique (redessinée à
  // chaque requête) au lieu d'être construite une fois avec la page.
  "use cache";
  cacheLife("max");
  // En base64 : du texte, que le cache garde tel quel (il ne restitue pas les Buffer).
  const lire = async (nom: string) => (await readFile(join(process.cwd(), "assets/polices", nom))).toString("base64");
  return Promise.all([
    lire("bricolage-grotesque-latin-700-normal.woff"),
    lire("inter-latin-400-normal.woff"),
    lire("inter-latin-600-normal.woff"),
  ]);
}

/**
 * Polices du site au format WOFF (next/og ne lit pas le WOFF2 servi aux lecteurs). Elles sont
 * dans le dépôt, sous licence SIL Open Font, pour que l'image se régénère sans réseau.
 */
export async function polices() {
  // next/og veut un ArrayBuffer : on le découpe exactement autour des octets décodés.
  const [titre, texte, texteFort] = (await lirePolices()).map((b64) => {
    const o = Buffer.from(b64, "base64");
    return o.buffer.slice(o.byteOffset, o.byteOffset + o.byteLength) as ArrayBuffer;
  });
  return [
    { name: "Bricolage", data: titre, weight: 700 as const, style: "normal" as const },
    { name: "Inter", data: texte, weight: 400 as const, style: "normal" as const },
    { name: "Inter", data: texteFort, weight: 600 as const, style: "normal" as const },
  ];
}

/** Le logo du site : trois colonnes de prix, la dernière en hausse. */
function Logo() {
  return (
    <svg width={40} height={40} viewBox="0 0 30 30">
      <rect x="3" y="15" width="6" height="12" rx="2" fill={C.encre} />
      <rect x="12" y="9" width="6" height="18" rx="2" fill={C.encre} />
      <rect x="21" y="3" width="6" height="24" rx="2" fill={C.hausse} />
    </svg>
  );
}

/** Cadre commun : marque en haut, contenu, source et avertissement en bas. */
export function Cadre({ droite, children }: { droite?: string; children: ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: C.papier,
        color: C.encre,
        fontFamily: "Inter",
        padding: "56px 72px 48px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Logo />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: 26, fontWeight: 600, letterSpacing: "-0.01em" }}>Observatoire des prix</span>
            <span style={{ fontSize: 18, color: C.encre2 }}>Marchés vivriers de Côte d&apos;Ivoire</span>
          </div>
        </div>
        {droite ? <span style={{ fontSize: 20, color: C.encre2 }}>{droite}</span> : null}
      </div>
      <div style={{ display: "flex", flex: 1 }}>{children}</div>
      <div style={{ display: "flex", borderTop: `2px solid ${C.encre}`, paddingTop: 18, fontSize: 18, color: C.encre2 }}>
        Source : bulletins hebdomadaires de l&apos;OCPV, en FCFA par kg. Les variations sont nos calculs, pas des chiffres officiels.
      </div>
    </div>
  );
}
