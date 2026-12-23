"use client";

import { useId, useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import { dateLongue, nombre } from "@/lib/format";
import { echelle, graduations } from "@/lib/graphique";
import { LIBELLE_FORMAT, type DonneesProduit, type SerieRegion } from "@/lib/donnees-produit";
import { useLargeur } from "@/lib/useLargeur";

export type SerieChoisie = SerieRegion & { couleur: 1 | 2 | 3 };

const COULEUR_TRAIT = { 1: "stroke-region-1", 2: "stroke-region-2", 3: "stroke-region-3" } as const;
const COULEUR_FOND = { 1: "fill-region-1", 2: "fill-region-2", 3: "fill-region-3" } as const;
export const COULEUR_PASTILLE = { 1: "bg-region-1", 2: "bg-region-2", 3: "bg-region-3" } as const;

const MOIS_COURTS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const JOUR_MS = 86_400_000;
const enJours = (annee: number, mois: number) => Math.round(Date.UTC(annee, mois, 1) / JOUR_MS);

type Point = { i: number; v: number; douteux: boolean };

/**
 * Découpe une série en morceaux de courbe. Deux semaines ne sont reliées que si elles se
 * suivent (7 jours d'écart) et ont le même format de bulletin : une semaine sans bulletin
 * reste un trou, on n'interpole rien. Un prix douteux coupe la courbe et reste visible.
 */
function decouper(points: Point[], d: DonneesProduit, X: (j: number) => number, Y: (v: number) => number) {
  const chemins: string[] = [];
  const isoles: Point[] = [];
  const douteux: Point[] = [];
  let courant: Point[] = [];
  const fermer = () => {
    if (courant.length >= 2) chemins.push(courant.map((p, k) => `${k ? "L" : "M"}${X(d.jours[p.i]).toFixed(1)},${Y(p.v).toFixed(1)}`).join(""));
    else if (courant.length === 1) isoles.push(courant[0]);
    courant = [];
  };
  for (const p of points) {
    if (p.douteux) {
      fermer();
      douteux.push(p);
      continue;
    }
    const avant = courant[courant.length - 1];
    if (avant && (d.jours[p.i] - d.jours[avant.i] !== 7 || d.formats[p.i] !== d.formats[avant.i])) fermer();
    courant.push(p);
  }
  fermer();
  return { chemins, isoles, douteux };
}

/** Écarte verticalement des étiquettes trop proches (au moins `ecart` pixels entre deux). */
function espacer<T extends { y: number }>(etiquettes: T[], ecart: number, min: number, max: number) {
  const triees = [...etiquettes].sort((a, b) => a.y - b.y);
  for (let k = 1; k < triees.length; k++) triees[k].y = Math.max(triees[k].y, triees[k - 1].y + ecart);
  const depassement = (triees.at(-1)?.y ?? 0) - max;
  if (depassement > 0) for (const e of triees) e.y = Math.max(min, e.y - depassement);
  return triees;
}

/**
 * Prix médian national semaine après semaine, et jusqu'à trois régions. Survol ou flèches du
 * clavier : les valeurs d'une semaine. Les deux formats de bulletin ne sont jamais reliés.
 */
export function CourbePrix({ d, choisies }: { d: DonneesProduit; choisies: SerieChoisie[] }) {
  const id = useId();
  const [cadre, L] = useLargeur<HTMLDivElement>();
  const [actif, setActif] = useState<number | null>(null);
  const [auClavier, setAuClavier] = useState(false);

  const etroit = L < 640;
  const H = etroit ? 300 : 400;
  const avecEtiquettes = !etroit && L >= 768;
  // Sur téléphone, les noms des formats passent sur une ligne à part, sous l'unité « F/kg ».
  const marge = useMemo(() => ({ haut: etroit ? 52 : 34, droite: avecEtiquettes ? 150 : 14, bas: 34, gauche: 56 }), [etroit, avecEtiquettes]);

  const g = useMemo(() => {
    const premier = d.jours[0];
    const dernier = d.jours[d.jours.length - 1];
    const X = echelle([premier, dernier === premier ? premier + 7 : dernier], [marge.gauche, L - marge.droite]);

    const valeurs = [
      ...d.national.map((p) => p.prix),
      ...choisies.flatMap((r) => r.points.filter((p) => !p[2]).map((p) => p[1])),
    ];
    const ticksY = graduations(0, Math.max(...valeurs, 1), etroit ? 4 : 5);
    const haut = ticksY[ticksY.length - 1];
    const Y = echelle([0, haut], [H - marge.bas, marge.haut]);
    // Un prix douteux hors de l'échelle est posé sur le bord haut, avec sa vraie valeur au survol.
    const Yborne = (v: number) => Math.max(marge.haut - 6, Y(v));

    const national = decouper(d.national.map((p) => ({ i: p.i, v: p.prix, douteux: false })), d, X, Y);
    const regions = choisies.map((r) => ({
      r,
      ...decouper(r.points.map(([i, v, s]) => ({ i, v, douteux: s === 1 })), d, X, Y),
    }));

    // Graduations du temps : chaque janvier, et chaque juillet sur grand écran.
    const ticksX: { x: number; texte: string }[] = [];
    const a0 = new Date(premier * JOUR_MS).getUTCFullYear();
    const a1 = new Date(dernier * JOUR_MS).getUTCFullYear();
    for (let a = a0; a <= a1; a++) {
      for (const m of etroit ? [0] : [0, 6]) {
        const j = enJours(a, m);
        if (j >= premier && j <= dernier) ticksX.push({ x: X(j), texte: m === 0 && etroit ? String(a) : `${MOIS_COURTS[m]} ${a}` });
      }
    }

    // Changement de format : une bande entre le dernier bulletin d'un format et le premier
    // de l'autre, sans trait qui les relie.
    const coupures: { x0: number; x1: number; avant: number; apres: number }[] = [];
    for (let k = 0; k + 1 < d.semaines.length; k++) {
      if (d.formats[k] !== d.formats[k + 1]) coupures.push({ x0: X(d.jours[k]) + 3, x1: X(d.jours[k + 1]) - 3, avant: k, apres: k + 1 });
    }

    // Étiquettes au bout des courbes, sur grand écran.
    const dernierPoint = (pts: Point[]) => pts.filter((p) => !p.douteux).at(-1);
    const etiquettes = avecEtiquettes
      ? espacer(
          [
            ...(d.national.length
              ? [{ texte: "Médiane nationale", y: Y(d.national[d.national.length - 1].prix) + 4, couleur: 0 as const, x: X(d.jours[d.national[d.national.length - 1].i]) }]
              : []),
            ...choisies.flatMap((r) => {
              const p = dernierPoint(r.points.map(([i, v, s]) => ({ i, v, douteux: s === 1 })));
              return p ? [{ texte: r.nom, y: Y(p.v) + 4, couleur: r.couleur, x: X(d.jours[p.i]) }] : [];
            }),
          ],
          16,
          marge.haut,
          H - marge.bas,
        )
      : [];

    return { X, Y, Yborne, ticksY, ticksX, national, regions, coupures, etiquettes };
  }, [d, choisies, L, H, etroit, avecEtiquettes, marge]);

  const nationalParIndice = useMemo(() => new Map(d.national.map((p) => [p.i, p])), [d]);

  function survol(e: PointerEvent<SVGSVGElement>) {
    const boite = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - boite.left) * L) / boite.width;
    let proche = 0;
    for (let k = 1; k < d.jours.length; k++) {
      if (Math.abs(g.X(d.jours[k]) - x) < Math.abs(g.X(d.jours[proche]) - x)) proche = k;
    }
    setAuClavier(false);
    setActif(proche);
  }

  function clavier(e: KeyboardEvent<HTMLDivElement>) {
    const dernier = d.semaines.length - 1;
    let i: number;
    if (e.key === "ArrowRight") i = actif === null ? dernier : Math.min(dernier, actif + 1);
    else if (e.key === "ArrowLeft") i = actif === null ? dernier : Math.max(0, actif - 1);
    else if (e.key === "Home") i = 0;
    else if (e.key === "End") i = dernier;
    else if (e.key === "Escape") return setActif(null);
    else return;
    e.preventDefault();
    setAuClavier(true);
    setActif(i);
  }

  const valeurRegion = (r: SerieChoisie, i: number) => r.points.find((p) => p[0] === i);
  const nat = actif === null ? undefined : nationalParIndice.get(actif);
  const annonce =
    actif === null
      ? ""
      : [
          `Semaine du ${dateLongue(d.semaines[actif])}`,
          nat ? `médiane nationale ${nombre(nat.prix)} F` : "pas de médiane nationale",
          ...choisies.map((r) => {
            const p = valeurRegion(r, actif);
            return `${r.nom} ${p ? `${nombre(p[1])} F${p[2] ? ", prix douteux" : ""}` : "pas de prix"}`;
          }),
        ].join(", ");
  const xActif = actif === null ? 0 : g.X(d.jours[actif]);
  const resume = `Prix médian national du produit, de ${dateLongue(d.semaines[0])} à ${dateLongue(d.semaines[d.semaines.length - 1])}${choisies.length ? `, avec ${choisies.map((r) => r.nom).join(", ")}` : ""}. Le tableau sous le graphique donne toutes les valeurs.`;

  return (
    <div ref={cadre} className="relative">
      <div
        tabIndex={0}
        role="group"
        aria-label={resume}
        aria-describedby={`${id}-aide`}
        onKeyDown={clavier}
        onBlur={() => setActif(null)}
        className="relative rounded-xl"
      >
        <p id={`${id}-aide`} className="sr-only">
          Flèches gauche et droite : passer d&apos;une semaine à l&apos;autre.
        </p>
        <p aria-live="polite" className="sr-only">
          {auClavier ? annonce : ""}
        </p>
        <svg
          viewBox={`0 0 ${L} ${H}`}
          width="100%"
          height={H}
          aria-hidden="true"
          onPointerMove={survol}
          onPointerLeave={() => setActif(null)}
          className="block overflow-visible font-sans"
        >
          <text x={marge.gauche - 10} y={14} textAnchor="end" className="fill-encre-3 text-xs">
            F/kg
          </text>
          {g.ticksY.map((v) => (
            <g key={v}>
              <line x1={marge.gauche} x2={L - marge.droite} y1={g.Y(v)} y2={g.Y(v)} className={v === 0 ? "stroke-axe" : "stroke-filet"} strokeWidth={1} />
              <text x={marge.gauche - 10} y={g.Y(v) + 4} textAnchor="end" className="fill-encre-3 text-xs tabular-nums">
                {nombre(v)}
              </text>
            </g>
          ))}
          {g.ticksX.map((t) => (
            <g key={t.texte}>
              <line x1={t.x} x2={t.x} y1={H - marge.bas} y2={H - marge.bas + 5} className="stroke-axe" strokeWidth={1} />
              <text x={t.x} y={H - marge.bas + 20} textAnchor="middle" className="fill-encre-3 text-xs">
                {t.texte}
              </text>
            </g>
          ))}

          {g.coupures.map((c) => (
            <g key={c.x0}>
              <rect x={c.x0} y={marge.haut} width={Math.max(0, c.x1 - c.x0)} height={H - marge.haut - marge.bas} className="fill-voile" />
              {c.x1 - c.x0 > 70 ? (
                <text x={(c.x0 + c.x1) / 2} y={marge.haut + 18} textAnchor="middle" className="fill-encre-2 text-xs">
                  <tspan x={(c.x0 + c.x1) / 2}>Aucun bulletin</tspan>
                  <tspan x={(c.x0 + c.x1) / 2} dy={15}>publié</tspan>
                </text>
              ) : null}
              <text x={c.x0 - 6} y={marge.haut - 10} textAnchor="end" className="fill-encre-2 text-xs font-medium">
                {LIBELLE_FORMAT[d.formats[c.avant]]}
              </text>
              <text x={c.x1 + 6} y={marge.haut - 10} className="fill-encre-2 text-xs font-medium">
                {LIBELLE_FORMAT[d.formats[c.apres]]}
              </text>
            </g>
          ))}

          {/* Médiane nationale : à l'encre seule, en gris quand des régions sont superposées. */}
          <g className={choisies.length ? "stroke-neutre" : "stroke-encre"}>
            {g.national.chemins.map((c, k) => (
              <path key={k} d={c} pathLength={1} fill="none" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" className="trace [--delai:.2s]" />
            ))}
          </g>
          {g.national.isoles.map((p) => (
            <circle key={p.i} cx={g.X(d.jours[p.i])} cy={g.Y(p.v)} r={2.5} className={choisies.length ? "fill-neutre" : "fill-encre"} />
          ))}

          {g.regions.map(({ r, chemins, isoles, douteux }) => (
            <g key={r.slug}>
              {chemins.map((c, k) => (
                <path key={k} d={c} pathLength={1} fill="none" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" className={`trace [--delai:0s] ${COULEUR_TRAIT[r.couleur]}`} />
              ))}
              {isoles.map((p) => (
                <circle key={p.i} cx={g.X(d.jours[p.i])} cy={g.Y(p.v)} r={2.5} className={COULEUR_FOND[r.couleur]} />
              ))}
              {douteux.map((p) => (
                <circle key={`d${p.i}`} cx={g.X(d.jours[p.i])} cy={g.Yborne(p.v)} r={4} strokeWidth={1.5} className={`fill-carte ${COULEUR_TRAIT[r.couleur]}`} />
              ))}
            </g>
          ))}

          {g.etiquettes.map((e) => (
            <text
              key={e.texte}
              x={L - marge.droite + 10}
              y={e.y}
              className={`text-xs font-semibold ${e.couleur === 0 ? (choisies.length ? "fill-encre-2" : "fill-encre") : "fill-encre"}`}
            >
              {e.couleur !== 0 ? <tspan className={COULEUR_FOND[e.couleur]}>● </tspan> : null}
              {e.texte}
            </text>
          ))}

          {actif !== null ? (
            <g>
              <line x1={xActif} x2={xActif} y1={marge.haut} y2={H - marge.bas} className="stroke-encre-3" strokeWidth={1} />
              {nat ? <circle cx={xActif} cy={g.Y(nat.prix)} r={4.5} strokeWidth={2} className={`stroke-carte ${choisies.length ? "fill-neutre" : "fill-encre"}`} /> : null}
              {choisies.map((r) => {
                const p = valeurRegion(r, actif);
                return p ? (
                  <circle key={r.slug} cx={xActif} cy={p[2] ? g.Yborne(p[1]) : g.Y(p[1])} r={4.5} strokeWidth={2} className={p[2] ? `fill-carte ${COULEUR_TRAIT[r.couleur]}` : `stroke-carte ${COULEUR_FOND[r.couleur]}`} />
                ) : null;
              })}
            </g>
          ) : null}
        </svg>

        {actif !== null ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-8 z-10 min-w-[200px] rounded-xl bg-encre px-3.5 py-2.5 text-[13px] leading-snug text-carte shadow-lg"
            style={
              xActif > L / 2
                ? { right: `${L - xActif + 12}px` }
                : { left: `${xActif + 12}px` }
            }
          >
            <p className="font-semibold">Semaine du {dateLongue(d.semaines[actif])}</p>
            <p className="mb-1.5 text-xs opacity-75">{LIBELLE_FORMAT[d.formats[actif]]}</p>
            <p className="flex justify-between gap-4">
              <span>Médiane nationale</span>
              <span className="font-semibold tabular-nums">{nat ? `${nombre(nat.prix)} F` : "—"}</span>
            </p>
            {choisies.map((r) => {
              const p = valeurRegion(r, actif);
              return (
                <p key={r.slug} className="flex justify-between gap-4">
                  <span className="flex items-center gap-1.5">
                    <span className={`size-2 rounded-full ${COULEUR_PASTILLE[r.couleur]}`} />
                    {r.nom}
                  </span>
                  <span className="font-semibold tabular-nums">{p ? `${nombre(p[1])} F${p[2] ? " · douteux" : ""}` : "—"}</span>
                </p>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
