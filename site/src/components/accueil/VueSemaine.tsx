import Link from "next/link";
import { MotsReveles } from "@/components/MotsReveles";
import { Surligne } from "@/components/Surligne";
import type { Tendance } from "@/lib/api";
import type { PageSemaine, SemaineComparee, SemaineNonComparee } from "@/lib/accueil";
import { dateCourte, dateLongue, enLettres, enMinuscule, enumerer, intervalle, pct } from "@/lib/format";
import { lienSemaine } from "@/lib/semaines";
import { MIN_REGIONS, SEUIL_NATIONAL } from "@/lib/seuils";
import { API_DOCS_URL, API_URL } from "@/lib/site";
import { Bandeau } from "./Bandeau";
import { BarreSemaine } from "./BarreSemaine";
import { CarteVedette } from "./CarteVedette";
import { ChiffresCles } from "./ChiffresCles";
import { EntreeSemaine } from "./EntreeSemaine";
import { AucuneVariationNette, ListeVariations } from "./ListeVariations";
import { RechercheProduit } from "./RechercheProduit";
import { TousLesProduits } from "./TousLesProduits";

const CONTENU = "mx-auto max-w-[1200px] px-5 sm:px-8";
const TITRE_SECTION = "font-titre text-[clamp(34px,4vw,46px)] leading-none font-bold tracking-[-0.03em]";

function Titre() {
  return (
    <h1 className="font-titre text-[clamp(52px,6.9vw,100px)] leading-[0.94] font-bold tracking-[-0.035em]">
      <span className="ligne-masquee">
        <span>Quoi de neuf</span>
      </span>
      <span className="ligne-masquee">
        <span className="[--delai:.09s]">cette semaine&nbsp;?</span>
      </span>
    </h1>
  );
}

/** Trois noms au plus, puis « et N autres ». */
function noms(tendances: Tendance[]) {
  const n = tendances.map((t) => enMinuscule(t.produit_nom));
  return n.length > 4 ? `${n.slice(0, 3).join(", ")} et ${n.length - 3} autres` : enumerer(n);
}

/** « Trois produits ont nettement augmenté », « Un produit a nettement baissé ». */
function combien(n: number, verbe: string) {
  return `${enLettres(n)} produit${n > 1 ? "s ont" : " a"} nettement ${verbe}`;
}

/** Le chapô, construit par des règles fixes à partir des données : aucun texte inventé. */
function Chapo({ hausses, baisses }: { hausses: Tendance[]; baisses: Tendance[] }) {
  const fort = (t: string) => <Surligne texte={t} />;
  const h = hausses.length;
  const b = baisses.length;
  if (h === 0 && b === 0) {
    return <>Aucun produit n&apos;a nettement augmenté ni baissé en quatre semaines.</>;
  }
  return (
    <>
      {h > 0 ? (
        <>
          {combien(h, "augmenté")} en quatre semaines : {fort(noms(hausses))}.
        </>
      ) : (
        <>Aucun produit n&apos;a nettement augmenté en quatre semaines.</>
      )}{" "}
      {b > 0 ? (
        <>
          {combien(b, "baissé")} : {fort(noms(baisses))}.
        </>
      ) : (
        <>Aucun n&apos;a nettement baissé.</>
      )}
    </>
  );
}

function MethodeEnBref({ semaine }: { semaine: string }) {
  const points = [
    {
      titre: "D'où viennent les prix",
      texte: "Des bulletins hebdomadaires de l'OCPV : un prix par produit et par région, en FCFA par kg, depuis janvier 2024.",
    },
    {
      titre: "Comment on calcule une hausse",
      texte: `Dans chaque région, on compare le prix à celui d'il y a 4 semaines. La variation nationale est la médiane de ces variations, s'il y a au moins ${MIN_REGIONS} régions comparables.`,
    },
    {
      titre: "Ce qu'on ne fait pas",
      texte: "On ne corrige ni n'estime aucun prix. Un prix douteux est signalé et sort des calculs. Une semaine sans bulletin reste vide.",
    },
  ];
  const bouton =
    "flex h-12 items-center rounded-full border border-axe px-[22px] font-semibold transition-colors hover:bg-voile";
  return (
    <section aria-labelledby="methode-en-bref" className="border-t border-filet">
      <h2 id="methode-en-bref" className="sr-only">
        La méthode en bref
      </h2>
      <div className={`${CONTENU} grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-x-12 gap-y-10 pt-[72px] pb-10`}>
        {points.map((p, i) => (
          <div key={p.titre} className="entre-au-defilement flex flex-col gap-2.5">
            <span className="text-[13px] font-semibold text-encre-3 tabular-nums">0{i + 1}</span>
            <h3 className="font-titre text-2xl font-[650] tracking-[-0.015em]">{p.titre}</h3>
            <p className="text-[15px] leading-relaxed text-pretty text-encre-2">{p.texte}</p>
          </div>
        ))}
      </div>
      <div className={`${CONTENU} flex flex-wrap gap-3 pb-20`}>
        <a href={`${API_URL}/prix/?du=${semaine}&au=${semaine}&format=csv`} className={bouton}>
          Télécharger les prix de la semaine (CSV)
        </a>
        <a href={API_DOCS_URL} className={bouton}>
          Documentation de l&apos;API
        </a>
        <Link href="/methode" className="flex h-12 items-center px-2 font-medium text-encre-2 transition-colors hover:text-encre">
          Lire la méthode complète&nbsp;→
        </Link>
      </div>
    </section>
  );
}

function VueComparee({ page }: { page: SemaineComparee }) {
  const { semaine, reference, hausses, baisses, comparables, nonComparables, vedette, regions } = page;
  const sousLeSeuil = (signe: 1 | -1) =>
    [...comparables]
      .filter((t) => signe * (t.variation_4_semaines_pct as number) > 0)
      .sort((a, b) => signe * ((b.variation_4_semaines_pct as number) - (a.variation_4_semaines_pct as number)))
      .slice(0, 2);

  return (
    <>
      <BarreSemaine semaine={semaine} nav={page.nav} />
      {page.bandeau ? (
        <Bandeau>
          <strong className="font-semibold">
            Le bulletin du {dateCourte(page.bandeau.dernier)} ne peut pas encore être comparé.
          </strong>{" "}
          Il faudrait celui du {dateCourte(page.bandeau.manquant)}, qui manque dans nos données. Vous voyez
          donc la dernière semaine comparable, celle du {dateCourte(semaine)}.{" "}
          <Link href="/methode#limites" className="underline decoration-axe underline-offset-[3px] hover:decoration-encre">
            Pourquoi&nbsp;?
          </Link>
        </Bandeau>
      ) : null}

      <section className={`${CONTENU} flex flex-col gap-10 pt-14 pb-[88px]`}>
        <div className="flex flex-wrap items-end gap-x-14 gap-y-8">
          <div className="flex min-w-0 flex-[1_1_640px] flex-col gap-6">
            <p className="surtitre apparait">Variations sur 4 semaines · {intervalle(reference, semaine)}</p>
            <Titre />
          </div>
          <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-6">
            {/* Le chapô s'affiche sans fondu : c'est le plus grand texte du haut de page, celui
                que Google chronomètre (LCP). Caché au départ, il retarde cette mesure. */}
            <p className="text-xl leading-normal text-pretty text-encre-2">
              <Chapo hausses={hausses} baisses={baisses} />
            </p>
            <div className="apparait [--delai:.35s]">
              <RechercheProduit produits={page.produits} />
            </div>
          </div>
        </div>
        <ChiffresCles
          hausses={hausses.length}
          baisses={baisses.length}
          alertes={page.alertesRegionales}
          comparables={comparables.length}
          suivis={page.tendances.length}
        />
        <CarteVedette tendance={vedette.tendance} sens={vedette.sens} regions={regions[vedette.tendance.produit] ?? []} />
      </section>

      <section aria-labelledby="hausses" className={`${CONTENU} pb-[72px]`}>
        <div className="entre-au-defilement mb-5 flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
          <div className="flex flex-col gap-1.5">
            <p className="surtitre">Seuil : {pct(SEUIL_NATIONAL, 0)} sur 4 semaines</p>
            <h2 id="hausses" className={TITRE_SECTION}>
              <MotsReveles texte="Les hausses nettes" />
            </h2>
          </div>
          {hausses.length ? (
            <p className="max-w-[34em] text-sm leading-normal text-pretty text-encre-2">
              Chaque point est une région, sur la même échelle pour tous les produits. Le trait plein
              marque la médiane, le pointillé le seuil d&apos;alerte régional.
            </p>
          ) : null}
        </div>
        {hausses.length ? (
          <ListeVariations tendances={hausses} regions={regions} sens="hausse" />
        ) : (
          <AucuneVariationNette sens="hausse" proches={sousLeSeuil(1)} />
        )}
      </section>

      <section aria-labelledby="baisses" className={`${CONTENU} pb-[72px]`}>
        <div className="entre-au-defilement mb-5 flex flex-col gap-1.5">
          <p className="surtitre">Seuil : {pct(-SEUIL_NATIONAL, 0)} sur 4 semaines</p>
          <h2 id="baisses" className={TITRE_SECTION}>
            <MotsReveles texte="Les baisses nettes" />
          </h2>
        </div>
        {baisses.length ? (
          <ListeVariations tendances={baisses} regions={regions} sens="baisse" />
        ) : (
          <AucuneVariationNette sens="baisse" proches={sousLeSeuil(-1)} />
        )}
      </section>

      <section aria-labelledby="tous" className={`${CONTENU} pb-[88px]`}>
        <div className="entre-au-defilement mb-5 flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <div className="flex flex-col gap-1.5">
            <p className="surtitre">{comparables.length} produits comparables</p>
            <h2 id="tous" className={TITRE_SECTION}>
              <MotsReveles texte="Tous les produits" />
            </h2>
          </div>
          <p className="max-w-[30em] text-sm text-encre-2">
            Variation nationale sur 4 semaines, de la plus forte hausse à la plus forte baisse.
          </p>
        </div>
        <TousLesProduits comparables={comparables} nonComparables={nonComparables} />
      </section>

      <MethodeEnBref semaine={semaine} />
    </>
  );
}

const RAISONS: Record<SemaineNonComparee["raison"], (p: SemaineNonComparee) => string> = {
  "sans-bulletin": (p) =>
    `Nous n'avons pas de bulletin pour la semaine du ${dateLongue(p.semaine)} : il n'est pas sur le portail de l'OCPV, ou il a été écarté parce qu'il était mal lu.`,
  "sans-reference": (p) =>
    `Pour calculer une variation sur 4 semaines, il faut aussi le bulletin du ${dateLongue(p.reference)}. Il manque dans nos données, et nous n'inventons pas de prix pour le remplacer.`,
  "trop-peu-de-regions": () =>
    `Aucun produit n'a au moins ${MIN_REGIONS} régions avec un prix fiable cette semaine et il y a 4 semaines.`,
};

function VueNonComparee({ page }: { page: SemaineNonComparee }) {
  return (
    <>
      <BarreSemaine semaine={page.semaine} nav={page.nav} />
      <section className={`${CONTENU} flex flex-col gap-8 pt-14 pb-24`}>
        <p className="surtitre apparait">Semaine du {dateLongue(page.semaine)}</p>
        <h1 className="font-titre text-[clamp(40px,5.4vw,72px)] leading-[0.98] font-bold tracking-[-0.035em] text-balance">
          <span className="ligne-masquee">
            <span>Cette semaine ne peut pas être comparée</span>
          </span>
        </h1>
        <p className="apparait max-w-[38em] text-xl leading-normal text-pretty text-encre-2 [--delai:.2s]">
          {RAISONS[page.raison](page)}
        </p>
        {page.derniere ? (
          <div className="apparait flex flex-wrap gap-3 [--delai:.3s]">
            <Link
              href={lienSemaine(page.nav.calendrier, page.derniere)}
              className="flex h-12 items-center rounded-full bg-encre px-6 font-semibold text-carte transition-opacity hover:opacity-85"
            >
              Voir la dernière semaine comparable
            </Link>
            <Link href="/methode#limites" className="flex h-12 items-center rounded-full border border-axe px-6 font-semibold transition-colors hover:bg-voile">
              Les limites des données
            </Link>
          </div>
        ) : null}
        <div className="apparait max-w-[560px] pt-6 [--delai:.4s]">
          <RechercheProduit produits={page.produits} />
        </div>
      </section>
    </>
  );
}

function VueVide() {
  return (
    <section className={`${CONTENU} flex flex-col gap-8 pt-14 pb-24`}>
      <Titre />
      <p className="apparait max-w-[38em] text-xl leading-normal text-pretty text-encre-2 [--delai:.25s]">
        Il faut au moins deux bulletins à 4 semaines d&apos;écart pour comparer des prix. Ce n&apos;est
        pas encore le cas dans nos données.
      </p>
    </section>
  );
}

/** Une semaine de « Quoi de neuf » : comparée, non comparable, ou rien à montrer. */
export function VueSemaine({ page }: { page: PageSemaine }) {
  return (
    <EntreeSemaine>
      {page.etat === "vide" ? (
        <VueVide />
      ) : page.etat === "non-comparee" ? (
        <VueNonComparee page={page} />
      ) : (
        <VueComparee page={page} />
      )}
    </EntreeSemaine>
  );
}
