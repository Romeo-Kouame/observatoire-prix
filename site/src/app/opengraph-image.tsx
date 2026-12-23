import { ImageResponse } from "next/og";
import { C, Cadre, polices, TAILLE } from "@/lib/partage";

export const alt = "Observatoire des prix : les prix des marchés vivriers de Côte d'Ivoire, semaine après semaine, d'après les bulletins de l'OCPV.";
export const size = TAILLE;
export const contentType = "image/png";

/** Image de partage du site, reprise par toutes les pages qui n'ont pas la leur. */
export default async function Image() {
  // Colonnes décoratives : la même idée que le logo, des prix qui montent et descendent.
  const colonnes = [42, 58, 50, 66, 61, 74, 69, 88, 80, 100];
  return new ImageResponse(
    (
      <Cadre>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "space-between", gap: 56 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 24, maxWidth: 680 }}>
            <span style={{ fontFamily: "Bricolage", fontSize: 76, lineHeight: 1, letterSpacing: "-0.035em" }}>
              Les prix des marchés vivriers, semaine après semaine
            </span>
            <span style={{ fontSize: 28, lineHeight: 1.35, color: C.encre2 }}>
              Historique, comparaison entre régions et hausses signalées, d&apos;après les bulletins de l&apos;OCPV.
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 300 }}>
            {colonnes.map((h, k) => (
              <div
                key={k}
                style={{
                  width: 26,
                  height: `${h}%`,
                  borderRadius: 6,
                  background: k === colonnes.length - 1 ? C.hausse : k % 2 ? C.encre : C.encre3,
                }}
              />
            ))}
          </div>
        </div>
      </Cadre>
    ),
    { ...TAILLE, fonts: await polices() },
  );
}
