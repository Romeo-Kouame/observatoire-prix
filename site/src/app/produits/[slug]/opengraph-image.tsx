import { ImageResponse } from "next/og";
import { sensDe } from "@/lib/accueil";
import { decouper } from "@/lib/courbe";
import { LIBELLE_FORMAT } from "@/lib/donnees-produit";
import { dateLongue, nombre, pct } from "@/lib/format";
import { echelle, graduations } from "@/lib/graphique";
import { C, Cadre, polices, TAILLE } from "@/lib/partage";
import { chargerProduit, produitsAConstruire } from "@/lib/produit";

export const alt = "Prix médian national du produit et son évolution récente, d'après les bulletins de l'OCPV.";
export const size = TAILLE;
export const contentType = "image/png";

// Mêmes produits construits au build que la page ; les autres à la première demande.
export async function generateStaticParams() {
  return (await produitsAConstruire()).map((slug) => ({ slug }));
}

const COULEUR = { hausse: C.hausseTexte, baisse: C.baisseTexte, neutre: C.encre } as const;
const L = 440;
const H = 250;

/** Image de partage d'un produit : son prix, sa variation et sa courbe récente. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const d = await chargerProduit(slug);
  const fonts = await polices();
  if (!d) {
    return new ImageResponse(<Cadre>{null}</Cadre>, { ...TAILLE, fonts });
  }

  const dernier = d.national.at(-1);
  const variation = [...d.national].reverse().find((p) => p.variation !== null);

  // Courbe du format en cours seulement : les deux formats ne se comparent pas.
  const format = dernier ? d.formats[dernier.i] : null;
  const points = d.national.filter((p) => d.formats[p.i] === format);
  const ticks = graduations(0, Math.max(...points.map((p) => p.prix), 1), 4);
  const X = echelle([d.jours[points[0]?.i ?? 0], d.jours[points.at(-1)?.i ?? 0] || 1], [8, L - 8]);
  const Y = echelle([0, ticks.at(-1) as number], [H - 4, 8]);
  const { chemins, isoles } = decouper(points.map((p) => ({ i: p.i, v: p.prix, douteux: false })), d.jours, d.formats, X, Y);

  const taille = d.nom.length > 26 ? 58 : d.nom.length > 16 ? 68 : 80;

  return new ImageResponse(
    (
      <Cadre droite={dernier ? `Semaine du ${dateLongue(d.semaines[dernier.i])}` : undefined}>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "space-between", gap: 48 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 30, flex: 1 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <span style={{ fontSize: 20, fontWeight: 600, letterSpacing: "0.08em", color: C.encre2, textTransform: "uppercase" }}>
                {d.categorie}
              </span>
              <span style={{ fontFamily: "Bricolage", fontSize: taille, lineHeight: 0.98, letterSpacing: "-0.035em" }}>{d.nom}</span>
            </div>
            <div style={{ display: "flex", gap: 44 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, borderTop: `2px solid ${C.encre}`, paddingTop: 12 }}>
                <span style={{ fontSize: 18, color: C.encre2 }}>Prix médian national</span>
                <span style={{ fontSize: 54, fontWeight: 600, letterSpacing: "-0.03em" }}>
                  {dernier ? `${nombre(dernier.prix)}\u202fF/kg` : "—"}
                </span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, borderTop: `2px solid ${C.encre}`, paddingTop: 12 }}>
                <span style={{ fontSize: 18, color: C.encre2 }}>
                  {variation ? `En 4 semaines, au ${dateLongue(d.semaines[variation.i])}` : "Variation sur 4 semaines"}
                </span>
                <span
                  style={{
                    fontSize: 54,
                    fontWeight: 600,
                    letterSpacing: "-0.03em",
                    color: variation ? COULEUR[sensDe(variation.variation)] : C.encre,
                  }}
                >
                  {variation ? pct(variation.variation as number) : "—"}
                </span>
              </div>
            </div>
          </div>

          {points.length >= 2 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10, background: C.carte, borderRadius: 24, padding: "22px 24px 18px" }}>
              <span style={{ fontSize: 17, color: C.encre2 }}>
                {format ? LIBELLE_FORMAT[format] : ""}, médiane nationale, depuis {dateLongue(d.semaines[points[0].i]).replace(/^\S+ /, "")}
              </span>
              <svg width={L} height={H} viewBox={`0 0 ${L} ${H}`}>
                {ticks.map((v) => (
                  <line key={v} x1={0} x2={L} y1={Y(v)} y2={Y(v)} stroke={v === 0 ? "#c9c3b5" : C.filet} strokeWidth={1} />
                ))}
                {chemins.map((c, k) => (
                  <path key={k} d={c} fill="none" stroke={C.encre} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
                ))}
                {isoles.map((p) => (
                  <circle key={p.i} cx={X(d.jours[p.i])} cy={Y(p.v)} r={3.5} fill={C.encre} />
                ))}
              </svg>
              <span style={{ fontSize: 15, color: C.encre3 }}>
                Échelle de 0 à {nombre(ticks.at(-1) as number)}&#8239;F/kg
              </span>
            </div>
          ) : null}
        </div>
      </Cadre>
    ),
    { ...TAILLE, fonts },
  );
}
