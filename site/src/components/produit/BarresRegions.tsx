"use client";

import { useEffect, useEffectEvent, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { dateLongue, nombre } from "@/lib/format";
import { LIBELLE_FORMAT, type DonneesProduit } from "@/lib/donnees-produit";
import { TableauDeplie } from "@/components/accueil/TableauDeplie";
import { COULEUR_PASTILLE, type SerieChoisie } from "./CourbePrix";

/** Temps passé sur chaque semaine pendant « Rejouer », et durée du glissement d'une semaine à l'autre. */
const PAS = 350;
const GLISSEMENT = 300;
const EASE_SORTIE = "cubic-bezier(.16, 1, .3, 1)";

const sansMouvement = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Toutes les régions pour une semaine, de la moins chère à la plus chère, avec la médiane
 * nationale. Le choix de la semaine ne demande rien au serveur : les prix sont déjà là.
 *
 * « Rejouer » fait défiler les semaines du même format de bulletin (jamais les deux séries à la
 * suite) : chaque région glisse vers son nouveau rang, chaque barre s'étire vers son nouveau
 * prix. Tout bouge en transform, sur la carte graphique (voir globals.css).
 */
export function BarresRegions({ d, choisies }: { d: DonneesProduit; choisies: SerieChoisie[] }) {
  const id = useId();
  const [i, setI] = useState(d.semaines.length - 1);
  const [lecture, setLecture] = useState(false);
  // Avant le premier changement de semaine, les barres entrent lentement et l'une après l'autre ;
  // ensuite, elles suivent la semaine au rythme de la lecture.
  const [touche, setTouche] = useState(false);
  const liste = useRef<HTMLUListElement>(null);
  // État à l'écran juste avant un changement de semaine : place de chaque ligne, longueur de
  // chaque barre, position de la médiane. Sert de point de départ aux glissements.
  const avant = useRef<{ hauts: Map<string, number>; echelles: Map<string, number>; mediane: number | null } | null>(null);

  const couleurs = useMemo(() => new Map(choisies.map((r) => [r.slug, r.couleur])), [choisies]);
  const lignes = useMemo(
    () =>
      d.regions
        .flatMap((r) => {
          const p = r.points.find((q) => q[0] === i);
          return p ? [{ slug: r.slug, nom: r.nom, prix: p[1], douteux: p[2] === 1 }] : [];
        })
        .sort((a, b) => a.prix - b.prix || a.nom.localeCompare(b.nom, "fr")),
    [d, i],
  );
  const nat = d.national.find((p) => p.i === i);
  // L'échelle ignore les prix douteux : un prix ×10 écraserait toutes les autres barres.
  const fiables = lignes.filter((l) => !l.douteux).map((l) => l.prix);
  const max = Math.max(...fiables, nat?.prix ?? 0, 1) * 1.08;
  const pos = (v: number) => Math.min(100, (v / max) * 100);
  const semainesDispo = d.semaines.map((s, k) => ({ s, k })).reverse();

  // Semaines rejouées : celles du même format que la semaine affichée.
  const debut = d.formats.indexOf(d.formats[i]);
  const fin = d.formats.lastIndexOf(d.formats[i]);

  /** Change de semaine en notant d'abord l'état à l'écran, pour partir de là. */
  function allerA(k: number) {
    const hauts = new Map<string, number>();
    liste.current?.querySelectorAll<HTMLElement>("li[data-region]").forEach((li) => {
      hauts.set(li.dataset.region as string, li.getBoundingClientRect().top);
    });
    avant.current = {
      hauts,
      echelles: new Map(lignes.map((l) => [l.slug, pos(l.prix) / 100])),
      mediane: nat ? pos(nat.prix) : null,
    };
    setTouche(true);
    setI(k);
  }

  // Chaque ligne part de son ancienne place et glisse jusqu'à la nouvelle (technique « FLIP »),
  // chaque barre part de son ancienne longueur, le trait de médiane de son ancienne position.
  // Animations Web plutôt que transitions CSS : elles n'envoient aucun événement à la page
  // (40 transitions par semaine faisaient travailler React pour rien). Trois passes séparées :
  // annuler, mesurer, animer, pour ne recalculer la page qu'une fois.
  useLayoutEffect(() => {
    const etat = avant.current;
    avant.current = null;
    if (!etat || !liste.current || sansMouvement()) return;
    const lis = [...liste.current.querySelectorAll<HTMLElement>("li[data-region]")];
    lis.forEach((li) => li.getAnimations({ subtree: true }).forEach((a) => a.cancel()));
    const hauts = lis.map((li) => li.getBoundingClientRect().top);
    const options = { duration: GLISSEMENT, easing: EASE_SORTIE };
    lis.forEach((li, k) => {
      const slug = li.dataset.region as string;
      const haut = etat.hauts.get(slug);
      if (haut === undefined) li.animate([{ opacity: 0 }, { opacity: 1 }], options);
      else if (Math.abs(haut - hauts[k]) > 0.5) {
        li.animate([{ transform: `translateY(${haut - hauts[k]}px)` }, { transform: "none" }], options);
      }
      const barre = li.querySelector<HTMLElement>("[data-barre]");
      if (barre) barre.animate([{ transform: `scaleX(${etat.echelles.get(slug) ?? 0})` }, { transform: barre.style.transform }], options);
      const trait = li.querySelector<HTMLElement>("[data-mediane]");
      if (trait && etat.mediane !== null) {
        trait.animate([{ transform: `translateX(${etat.mediane}%)` }, { transform: trait.style.transform }], options);
      }
    });
  }, [i]);

  // Lecture : une semaine tous les PAS millisecondes, arrêt sur la dernière du format. La
  // minuterie repart à chaque semaine ; avancer() lit toujours l'état du dernier affichage.
  const avancer = useEffectEvent(() => {
    if (i >= fin) setLecture(false);
    else allerA(i + 1);
  });
  useEffect(() => {
    if (!lecture) return;
    const minuterie = setTimeout(avancer, PAS);
    return () => clearTimeout(minuterie);
  }, [lecture, i]);

  function basculer() {
    if (lecture) return setLecture(false);
    if (i >= fin) allerA(debut);
    setLecture(true);
  }

  const libelle = lecture ? "Pause" : i >= fin ? "Rejouer" : "Reprendre";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-semaine`} className="text-sm font-semibold">
              Semaine
            </label>
            <select
              id={`${id}-semaine`}
              value={i}
              onChange={(e) => {
                setLecture(false);
                allerA(Number(e.target.value));
              }}
              className="h-11 rounded-full border border-axe bg-carte px-4 text-[15px]"
            >
              {semainesDispo.map(({ s, k }) => (
                <option key={s} value={k}>
                  {dateLongue(s)}
                </option>
              ))}
            </select>
          </div>
          {fin > debut ? (
            <button
              type="button"
              onClick={basculer}
              aria-describedby={`${id}-rejouer`}
              className="flex h-11 items-center gap-2 rounded-full border border-axe px-5 font-semibold transition-colors hover:bg-voile"
            >
              <span aria-hidden="true" className="w-3 text-center text-xs">
                {lecture ? "❚❚" : "▶"}
              </span>
              {libelle}
            </button>
          ) : null}
          <p id={`${id}-rejouer`} className="sr-only">
            Fait défiler les semaines du {dateLongue(d.semaines[debut])} au {dateLongue(d.semaines[fin])}, celles
            du même format de bulletin.
          </p>
        </div>
        <p className="text-sm text-encre-2">
          {LIBELLE_FORMAT[d.formats[i]]} · {lignes.length} régions
          {lignes.length > fiables.length ? `, dont ${lignes.length - fiables.length} au prix douteux` : ""}
          {nat ? (
            <>
              {" "}
              · médiane nationale <strong className="font-semibold text-encre">{nombre(nat.prix)}&#8239;F/kg</strong>
            </>
          ) : null}
        </p>
      </div>

      {/* Pendant la lecture, will-change garde les calques des lignes, barres et traits d'une
          semaine à l'autre, au lieu de les recréer et de les redessiner à chaque fois. */}
      <ul
        ref={liste}
        className={`flex flex-col ${lecture ? "[&_[data-barre]]:will-change-transform [&_[data-mediane]]:will-change-transform [&_li]:will-change-transform" : ""}`}
      >
        {lignes.map((l, k) => {
          const couleur = couleurs.get(l.slug);
          return (
            <li
              key={l.slug}
              data-region={l.slug}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-1.5 sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)_120px]"
            >
              <span className={`col-start-1 row-start-1 flex min-w-0 items-center gap-2 text-sm ${couleur ? "font-semibold" : ""}`}>
                {couleur ? <span className={`size-2.5 flex-none rounded-full ${COULEUR_PASTILLE[couleur]}`} aria-hidden="true" /> : null}
                <span className="truncate">{l.nom}</span>
              </span>
              <span className="relative col-span-2 col-start-1 row-start-2 h-4 sm:col-span-1 sm:col-start-2 sm:row-start-1" aria-hidden="true">
                {/* Le trait de médiane fait toute la largeur de la piste, son bord gauche est le
                    trait : translateX en % le place. Le cadre coupe ce qui dépasse à droite, pour
                    ne jamais élargir la page. */}
                {nat ? (
                  <span className="absolute inset-x-0 -inset-y-1.5 overflow-clip">
                    <span
                      data-mediane
                      className="absolute inset-0 border-l border-encre"
                      style={{ transform: `translateX(${pos(nat.prix)}%)` }}
                    />
                  </span>
                ) : null}
                <span
                  data-barre
                  className={`barre-depuis-zero absolute inset-0 rounded-r ${touche ? "" : "suit-la-valeur"} ${
                    l.douteux ? "border-[1.5px] border-dashed border-encre-3" : couleur ? COULEUR_PASTILLE[couleur] : "bg-neutre"
                  }`}
                  style={{ transform: `scaleX(${pos(l.prix) / 100})`, ["--delai" as string]: `${200 + k * 25}ms` }}
                />
              </span>
              <span className="col-start-2 row-start-1 text-right text-sm whitespace-nowrap tabular-nums sm:col-start-3">
                {nombre(l.prix)}&#8239;F{l.douteux ? <span className="text-encre-3"> · douteux</span> : null}
              </span>
            </li>
          );
        })}
      </ul>

      <p className="text-[13px] text-encre-2">
        Le trait vertical marque la médiane nationale. Une barre en pointillé est un prix douteux : il est publié
        tel quel par l&apos;OCPV, mais il n&apos;entre pas dans la médiane.
      </p>

      <TableauDeplie resume="Voir cette semaine en tableau">
        <table className="tableau min-w-[420px]">
          <thead>
            <tr>
              <th scope="col">Région</th>
              <th scope="col" className="text-right">Prix (F/kg)</th>
              <th scope="col" className="text-right">Prix douteux</th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l) => (
              <tr key={l.slug}>
                <th scope="row">{l.nom}</th>
                <td className="text-right">{nombre(l.prix)}</td>
                <td className="text-right">{l.douteux ? "Oui" : "Non"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableauDeplie>
    </div>
  );
}
