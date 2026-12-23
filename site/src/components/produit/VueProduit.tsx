import { Suspense } from "react";
import { FilAriane } from "@/components/FilAriane";
import { TableauDeplie } from "@/components/accueil/TableauDeplie";
import { LIBELLE_FORMAT, type DonneesProduit } from "@/lib/donnees-produit";
import { dateCourte, dateLongue, nombre, pct } from "@/lib/format";
import { sensDe } from "@/lib/accueil";
import { API_URL } from "@/lib/site";
import { ExplorateurAvecAdresse, ExplorateurPrix } from "./ExplorateurPrix";

const COULEUR = { hausse: "text-hausse-texte", baisse: "text-baisse-texte", neutre: "text-encre" } as const;

function Chiffres({ d }: { d: DonneesProduit }) {
  const dernier = d.national[d.national.length - 1];
  const variation = [...d.national].reverse().find((p) => p.variation !== null);
  const chiffres = [
    {
      titre: "Prix médian national",
      valeur: dernier ? `${nombre(dernier.prix)}\u202fF` : "—",
      note: dernier ? `par kg · semaine du ${dateCourte(d.semaines[dernier.i])}` : "aucun prix fiable",
      classe: "",
    },
    {
      titre: "Variation sur 4 semaines",
      valeur: variation ? pct(variation.variation as number) : "—",
      note: variation ? `semaine du ${dateCourte(d.semaines[variation.i])} · ${variation.comparables} régions` : "jamais calculable",
      classe: variation ? COULEUR[sensDe(variation.variation)] : "",
    },
    {
      titre: "Régions relevées",
      valeur: dernier ? String(dernier.regions) : "—",
      note: "au prix fiable, dernière semaine",
      classe: "",
    },
    {
      titre: "Écart entre régions",
      valeur: dernier ? `${nombre(dernier.min)}–${nombre(dernier.max)}` : "—",
      note: "F/kg, de la moins chère à la plus chère",
      classe: "",
    },
  ];
  return (
    <dl className="apparait grid grid-cols-2 gap-x-6 gap-y-8 [--delai:.35s] md:grid-cols-4">
      {chiffres.map((c) => (
        <div key={c.titre} className="flex flex-col gap-1.5 border-t-2 border-encre pt-4">
          <dt className="text-[13px] text-encre-2">{c.titre}</dt>
          <dd className={`text-[clamp(32px,4vw,44px)] leading-none font-semibold tracking-[-0.03em] whitespace-nowrap ${c.classe}`}>{c.valeur}</dd>
          <dd className="text-xs leading-snug text-encre-3">{c.note}</dd>
        </div>
      ))}
    </dl>
  );
}

function Chapo({ d }: { d: DonneesProduit }) {
  const dernier = d.national[d.national.length - 1];
  const variation = [...d.national].reverse().find((p) => p.variation !== null);
  if (!dernier) return <>Aucun prix fiable n&apos;a encore été publié pour ce produit.</>;
  const fort = (t: string) => <strong className="font-semibold text-encre">{t}</strong>;
  return (
    <>
      Semaine du {dateLongue(d.semaines[dernier.i])} : {fort(`${nombre(dernier.prix)}\u202fF/kg`)} en médiane nationale,
      calculée sur {dernier.regions} régions au prix fiable.{" "}
      {variation === undefined ? (
        <>Aucune variation sur 4 semaines n&apos;a pu être calculée pour ce produit.</>
      ) : variation.i === dernier.i ? (
        <>
          En 4 semaines, la médiane des variations régionales est de {fort(pct(variation.variation as number))}.
        </>
      ) : (
        <>
          Pas de variation calculable cette semaine-là. La dernière, semaine du {dateLongue(d.semaines[variation.i])}, était
          de {fort(pct(variation.variation as number))}.
        </>
      )}
    </>
  );
}

function TableauNational({ d }: { d: DonneesProduit }) {
  return (
    <TableauDeplie resume="Voir la courbe nationale en tableau">
      <table className="tableau min-w-[640px]">
        <thead>
          <tr>
            <th scope="col">Semaine</th>
            <th scope="col">Format</th>
            <th scope="col" className="text-right">Prix médian (F/kg)</th>
            <th scope="col" className="text-right">Fourchette</th>
            <th scope="col" className="text-right">Régions</th>
            <th scope="col" className="text-right">Variation sur 4 semaines</th>
          </tr>
        </thead>
        <tbody>
          {[...d.national].reverse().map((p) => (
            <tr key={p.i}>
              <th scope="row">{dateLongue(d.semaines[p.i])}</th>
              <td>{LIBELLE_FORMAT[d.formats[p.i]]}</td>
              <td className="text-right">{nombre(p.prix)}</td>
              <td className="text-right">
                {nombre(p.min)}–{nombre(p.max)}
              </td>
              <td className="text-right">{p.regions}</td>
              <td className="text-right">{p.variation === null ? "—" : pct(p.variation)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableauDeplie>
  );
}

const NOTE = (
  <div className="flex flex-col gap-2 text-sm leading-relaxed text-pretty text-encre-2 md:max-w-[62em]">
    <p>
      <strong className="font-semibold text-encre">Pourquoi la courbe et la variation peuvent différer.</strong> La
      courbe suit la médiane des régions relevées chaque semaine. La variation sur 4 semaines compare chaque région à
      elle-même, puis prend la médiane de ces variations. Quand les régions relevées changent d&apos;une semaine à
      l&apos;autre, les deux chiffres ne racontent pas tout à fait la même chose.
    </p>
    <p>
      Les deux formats de bulletin ne se comparent pas : jusqu&apos;en août 2024, l&apos;OCPV publiait un prix de détail ;
      depuis février 2025, un prix moyen. Aucun bulletin n&apos;a été publié entre les deux. Une semaine sans bulletin reste
      vide : la courbe n&apos;y passe pas.
    </p>
  </div>
);

/** La page d'un produit. */
export function VueProduit({ d }: { d: DonneesProduit }) {
  const contenu = "mx-auto max-w-[1200px] px-5 sm:px-8";
  const tableau = <TableauNational d={d} />;
  const bouton = "flex h-12 items-center rounded-full border border-axe px-[22px] font-semibold transition-colors hover:bg-voile";
  return (
    <div className="pb-20">
      <div className={`${contenu} pt-4`}>
        <FilAriane etapes={[{ libelle: "Accueil", href: "/" }, { libelle: "Produits", href: "/produits" }, { libelle: d.nom }]} />
      </div>
      <header className={`${contenu} flex flex-col gap-8 pt-8 pb-14`}>
        <div className="flex flex-wrap items-end gap-x-14 gap-y-6">
          <div className="flex min-w-0 flex-[1_1_560px] flex-col gap-5">
            <p className="surtitre apparait">{d.categorie}</p>
            <h1 className="font-titre text-[clamp(44px,6vw,84px)] leading-[0.96] font-bold tracking-[-0.035em] text-balance">
              <span className="ligne-masquee">
                <span>{d.nom}</span>
              </span>
            </h1>
          </div>
          <p className="apparait min-w-0 flex-[1_1_340px] text-lg leading-normal text-pretty text-encre-2 [--delai:.2s]">
            <Chapo d={d} />
          </p>
        </div>
        <Chiffres d={d} />
      </header>

      <div className={`${contenu} flex flex-col gap-[72px]`}>
        <Suspense fallback={<ExplorateurPrix d={d} regionsUrl={null} note={NOTE} tableau={tableau} />}>
          <ExplorateurAvecAdresse d={d} note={NOTE} tableau={tableau} />
        </Suspense>

        <section aria-labelledby="telecharger" className="flex flex-col gap-4 border-t border-filet pt-12">
          <h2 id="telecharger" className="font-titre text-2xl font-[650] tracking-[-0.015em]">
            Réutiliser ces données
          </h2>
          <p className="max-w-[46em] text-[15px] leading-relaxed text-encre-2">
            Tous les prix de ce produit, région par région, tels que publiés par l&apos;OCPV. Les prix douteux sont
            présents et marqués. Réutilisation non commerciale, en citant l&apos;OCPV et en signalant nos calculs.
          </p>
          <div className="flex flex-wrap gap-3">
            <a href={`${API_URL}/prix/?produit=${d.slug}&format=csv`} className={bouton}>
              Télécharger l&apos;historique (CSV)
            </a>
            <a href={`${API_URL}/tendances/?produit=${d.slug}`} className={bouton}>
              Courbe nationale en JSON
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
