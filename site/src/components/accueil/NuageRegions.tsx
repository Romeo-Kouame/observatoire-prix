"use client";

import {
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { pct } from "@/lib/format";
import { echelle, essaim, graduations } from "@/lib/graphique";
import { SEUIL_REGIONAL, type PointRegion } from "@/lib/seuils";

// Dimensions en unités du SVG : le dessin s'adapte ensuite à la largeur de la carte.
const L = 680;
const H = 200;
const MARGE = 28;
const CENTRE = 82;
const RAYON = 7;
const PAS = 15;
const AXE = 140;
/** Rayon de la zone de survol : bien plus large que le point (24 px au moins). */
const ZONE = 24;
/** Largeur moyenne d'un caractère d'Inter en 13 px, pour éviter les chevauchements. */
const LARGEUR_CARACTERE = 7.2;

const garder = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));

/**
 * Un point par région comparable, sur un axe de variation. Les points partent de la médiane
 * et vont à leur place : le chiffre national est la médiane de ces points.
 * Survol ou flèches du clavier : la région et sa variation.
 */
export function NuageRegions({ points, mediane, description }: { points: PointRegion[]; mediane: number; description: string }) {
  const id = useId();
  const svg = useRef<SVGSVGElement>(null);
  const [actif, setActif] = useState<number | null>(null);
  const [auClavier, setAuClavier] = useState(false);

  const g = useMemo(() => {
    const vs = points.map((p) => p.variation);
    const ticks = graduations(Math.min(...vs, 0, -10), Math.max(...vs, SEUIL_REGIONAL + 10), 6);
    const X = echelle([ticks[0], ticks[ticks.length - 1]], [MARGE, L - MARGE]);
    const xs = points.map((p) => X(p.variation));
    const ys = essaim(xs, RAYON, PAS, 3).map((d) => CENTRE + d);
    const mx = X(mediane);

    // Étiquettes des deux extrêmes : au-dessus du point, sinon dessous, sinon rien (le
    // survol et le tableau donnent alors l'information). Jamais sur un autre point.
    const touche = (gauche: number, droite: number, haut: number, bas: number, sauf: number) =>
      (gauche < mx && mx < droite) ||
      xs.some((x, j) => j !== sauf && x > gauche - RAYON && x < droite + RAYON && ys[j] > haut - RAYON && ys[j] < bas + RAYON);
    const etiqueter = (i: number) => {
      const p = points[i];
      const texte = `${p.nom} ${pct(p.variation)}`;
      const largeur = texte.length * LARGEUR_CARACTERE;
      const x = xs[i];
      const ancre: "start" | "middle" | "end" =
        x - largeur / 2 < MARGE ? "start" : x + largeur / 2 > L - MARGE ? "end" : "middle";
      const ax = ancre === "start" ? x - RAYON : ancre === "end" ? x + RAYON : x;
      const gauche = ancre === "start" ? ax : ancre === "end" ? ax - largeur : ax - largeur / 2;
      for (const y of [ys[i] - 14, ys[i] + 24]) {
        if (y + 3 > AXE - 2 || y - 11 < 28) continue;
        if (!touche(gauche, gauche + largeur, y - 11, y + 3, i)) return { x: ax, y, ancre, texte };
      }
      return null;
    };
    const extremes = points.length > 1 ? [0, points.length - 1] : [0];
    const etiquettes = extremes.map(etiqueter).filter((e) => e !== null);

    return { ticks, X, xs, ys, mx, sx: X(SEUIL_REGIONAL), etiquettes };
  }, [points, mediane]);

  function survol(e: PointerEvent<SVGSVGElement>) {
    const cadre = svg.current?.getBoundingClientRect();
    if (!cadre) return;
    const x = ((e.clientX - cadre.left) * L) / cadre.width;
    const y = ((e.clientY - cadre.top) * H) / cadre.height;
    let proche: number | null = null;
    let distance = ZONE ** 2;
    g.xs.forEach((px, i) => {
      const d = (px - x) ** 2 + (g.ys[i] - y) ** 2;
      if (d < distance) {
        distance = d;
        proche = i;
      }
    });
    setAuClavier(false);
    setActif(proche);
  }

  function clavier(e: KeyboardEvent<HTMLDivElement>) {
    const dernier = points.length - 1;
    let i: number;
    switch (e.key) {
      case "ArrowRight":
      case "ArrowUp":
        i = actif === null ? 0 : Math.min(dernier, actif + 1);
        break;
      case "ArrowLeft":
      case "ArrowDown":
        i = actif === null ? dernier : Math.max(0, actif - 1);
        break;
      case "Home":
        i = 0;
        break;
      case "End":
        i = dernier;
        break;
      case "Escape":
        setActif(null);
        return;
      default:
        return;
    }
    e.preventDefault();
    setAuClavier(true);
    setActif(i);
  }

  const choisi = actif === null ? null : points[actif];
  const position = actif === null ? 0 : g.xs[actif] / L;

  return (
    <div className="-mx-2 overflow-x-auto px-2 pt-1 pb-2">
      <div
        tabIndex={0}
        role="group"
        aria-label={description}
        aria-describedby={`${id}-aide`}
        onKeyDown={clavier}
        onBlur={() => setActif(null)}
        className="relative min-w-[560px] rounded-xl"
      >
        <p id={`${id}-aide`} className="sr-only">
          Flèches gauche et droite : parcourir les régions, de la plus forte baisse à la plus forte
          hausse.
        </p>
        <p aria-live="polite" className="sr-only">
          {auClavier && choisi
            ? `${choisi.nom} : ${pct(choisi.variation)}${choisi.alerte ? ", en alerte" : ""}.`
            : ""}
        </p>
        <svg
          ref={svg}
          viewBox={`0 0 ${L} ${H}`}
          aria-hidden="true"
          onPointerMove={survol}
          onPointerLeave={() => setActif(null)}
          className="block h-auto w-full overflow-visible font-sans"
        >
          {g.ticks.map((v) => (
            <g key={v}>
              <line x1={g.X(v)} x2={g.X(v)} y1={30} y2={AXE} className="stroke-filet" strokeWidth={1} />
              <text x={g.X(v)} y={162} textAnchor="middle" className="fill-encre-3 text-[13px]">
                {v === 0 ? "0" : pct(v, 0)}
              </text>
            </g>
          ))}
          <line x1={MARGE} x2={L - MARGE} y1={AXE} y2={AXE} className="stroke-axe" strokeWidth={1} />

          <line x1={g.sx} x2={g.sx} y1={34} y2={AXE} className="stroke-encre-3" strokeWidth={1.5} strokeDasharray="6 4" />
          <text x={garder(g.sx, 70, L - 70)} y={190} textAnchor="middle" className="fill-encre-2 text-[13px]">
            seuil régional {pct(SEUIL_REGIONAL, 0)}
          </text>
        </svg>

        {/* Ce qui bouge est posé en calques HTML au-dessus du dessin fixe (voir globals.css) :
            le trait de médiane, son libellé, chaque point et les étiquettes. Les calques ont le
            même repère que le SVG, dans le même ordre de dessin qu'avant. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <svg
            viewBox={`0 0 ${L} ${H}`}
            className="dresse absolute inset-0 size-full overflow-visible [--delai:.55s]"
            style={{ "--origine-y": `${(AXE / H) * 100}%` } as CSSProperties}
          >
            <line x1={g.mx} x2={g.mx} y1={AXE} y2={26} className="stroke-encre" strokeWidth={2} />
          </svg>
          <svg viewBox={`0 0 ${L} ${H}`} className="apparait absolute inset-0 size-full overflow-visible font-sans [--delai:1.2s]">
            <text x={garder(g.mx, 70, L - 70)} y={18} textAnchor="middle" className="fill-encre text-sm font-semibold">
              médiane {pct(mediane)}
            </text>
          </svg>

          {points.map((p, i) => (
            <Pastille
              key={p.slug}
              x={g.xs[i]}
              y={g.ys[i]}
              demi={RAYON + 1}
              className="glisse"
              style={{ "--dx": `${((g.mx - g.xs[i]) / (2 * (RAYON + 1))) * 100}%`, "--delai": `${700 + i * 35}ms` } as CSSProperties}
            >
              <circle r={RAYON} className={p.alerte ? "fill-hausse stroke-carte" : "fill-neutre stroke-carte"} strokeWidth={2} />
            </Pastille>
          ))}

          <svg viewBox={`0 0 ${L} ${H}`} className="apparait absolute inset-0 size-full overflow-visible font-sans [--delai:1.5s]">
            {g.etiquettes.map((e) => (
              <text
                key={e.texte}
                x={e.x}
                y={e.y}
                textAnchor={e.ancre}
                className="fill-encre-2 stroke-carte text-[13px] [paint-order:stroke] [stroke-linejoin:round] [stroke-width:4px]"
              >
                {e.texte}
              </text>
            ))}
          </svg>

          {actif !== null ? (
            <Pastille x={g.xs[actif]} y={g.ys[actif]} demi={12}>
              <circle r={11} className="fill-none stroke-encre" strokeWidth={2} />
            </Pastille>
          ) : null}
        </div>

        {choisi ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-10 rounded-xl bg-encre px-3 py-2 text-[13px] leading-snug whitespace-nowrap text-carte shadow-lg"
            style={{
              left: `${position * 100}%`,
              top: `${((g.ys[actif as number] - 14) / H) * 100}%`,
              transform: `translate(${position < 0.15 ? "-15%" : position > 0.85 ? "-85%" : "-50%"}, -100%)`,
            }}
          >
            <strong className="block font-semibold">{choisi.nom}</strong>
            {pct(choisi.variation)} en 4 semaines
            {choisi.alerte ? " · en alerte" : ""}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Un petit SVG centré sur (x, y) du repère L × H, posé en HTML pour pouvoir bouger seul. Sa
 * taille suit celle du graphique, comme le reste du dessin. Avec --dx en pourcentage de sa
 * largeur (2 × demi), translateX(--dx) le décale de dx unités du repère.
 */
function Pastille({
  x,
  y,
  demi,
  className = "",
  style,
  children,
}: {
  x: number;
  y: number;
  demi: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <svg
      viewBox={`${-demi} ${-demi} ${2 * demi} ${2 * demi}`}
      className={`absolute h-auto overflow-visible ${className}`}
      style={{ left: `${((x - demi) / L) * 100}%`, top: `${((y - demi) / H) * 100}%`, width: `${((2 * demi) / L) * 100}%`, ...style }}
    >
      {children}
    </svg>
  );
}
