import type { Metadata } from "next";
import Link from "next/link";
import { MotsReveles } from "@/components/MotsReveles";
import { TitrePage } from "@/components/TitrePage";
import { TransitionPage } from "@/components/TransitionPage";
import { CONDITIONS_URL, DEPOT_URL, PORTAIL_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Méthode et sources",
  description:
    "D'où viennent les prix, comment l'Observatoire calcule les variations et les hausses, et ce que les chiffres ne disent pas.",
  alternates: { canonical: "/methode" },
};

export default function Methode() {
  return (
    <TransitionPage>
      <div className="mx-auto max-w-[1200px] px-5 pb-24 sm:px-8">
        <TitrePage surtitre="Méthode et sources" titre="Comment on obtient ces chiffres">
          <p>
            D&apos;où viennent les prix, comment on calcule une hausse, et ce que les chiffres ne
            disent pas.
          </p>
        </TitrePage>

        <div className="texte-long">
          <h2>
            <MotsReveles texte="D'où viennent les prix" />
          </h2>
          <p>
            Chaque semaine, l&apos;Office d&apos;aide à la commercialisation des produits vivriers
            (OCPV) publie un bulletin en PDF sur le{" "}
            <a href={PORTAIL_URL}>portail de la Direction générale de l&apos;Économie</a>. Il donne
            les prix d&apos;une trentaine de produits (céréales, féculents, légumes, poissons,
            viandes) dans 24 régions et districts, en <strong>FCFA par kg</strong>.
          </p>
          <p>
            L&apos;Observatoire lit ces bulletins automatiquement. Sur les 97 publiés de janvier 2024
            à décembre 2026, 95 sont lus. Les deux autres sont écartés (voir « Limites »). Des
            semaines manquent sur le portail, surtout en 2024 et 2025.
          </p>

          <h3>Deux formats qu&apos;on ne mélange pas</h3>
          <ul>
            <li>
              Jusqu&apos;au bulletin du 5 août 2024 : un prix de <strong>gros</strong> et un prix de{" "}
              <strong>détail</strong>.
            </li>
            <li>
              Depuis celui du 10 février 2025 : un prix <strong>minimum</strong>, un{" "}
              <strong>maximum</strong> et un <strong>moyen</strong>.
            </li>
          </ul>
          <p>
            Aucun bulletin n&apos;est publié entre les deux, donc la date exacte du changement est
            inconnue. Le site suit le prix de détail avant, le prix moyen après, et ne compare jamais
            les deux séries.
          </p>

          <h2>
            <MotsReveles texte="Comment on lit un bulletin" />
          </h2>
          <ul>
            <li>
              Chaque prix est rattaché à sa colonne <strong>par sa position dans la page</strong>, pas
              par son rang dans la ligne : une case vide ne décale donc rien.
            </li>
            <li>
              Si un contrôle échoue (un nombre perdu, une région illisible), le bulletin entier est
              mis de côté. On ne charge pas un bulletin à moitié.
            </li>
            <li>
              Les noms de produits et de régions varient d&apos;un bulletin à l&apos;autre. Ils sont
              harmonisés à partir d&apos;une liste vérifiée à la main.
            </li>
          </ul>

          <h2>
            <MotsReveles texte="Les prix douteux" />
          </h2>
          <p>Un prix est marqué <strong>douteux</strong> dans deux cas :</p>
          <ul>
            <li>
              il vaut plus de trois fois, ou moins d&apos;un tiers, la médiane nationale de la
              semaine (quand au moins 5 régions ont un prix) ;
            </li>
            <li>
              le bulletin publie un prix moyen alors que la case du minimum ou du maximum est vide.
            </li>
          </ul>
          <p>
            Un prix douteux n&apos;est <strong>jamais corrigé ni effacé</strong> : il reste visible,
            avec sa marque, mais il sort des calculs. Après lecture du PDF, il peut être confirmé
            (il redevient normal) ou jugé aberrant (il reste douteux).
          </p>

          <h2 id="calcul">
            <MotsReveles texte="Comment on calcule une hausse" />
          </h2>
          <h3>Dans une région</h3>
          <p>
            On compare le prix de la semaine à celui de la même région{" "}
            <strong>4 semaines plus tôt</strong>. Il faut que les deux prix existent et qu&apos;aucun
            ne soit douteux. Si le bulletin d&apos;il y a 4 semaines manque, la variation reste vide :
            on ne l&apos;estime pas.
          </p>
          <p>
            <strong>Alerte régionale</strong> : une hausse d&apos;au moins 25&nbsp;%. Il y en a
            environ 60 par semaine.
          </p>
          <h3>Dans tout le pays</h3>
          <p>
            La variation nationale d&apos;un produit est la <strong>médiane des variations
            régionales</strong>, à condition d&apos;avoir au moins 5 régions comparables. Une{" "}
            <strong>hausse nette</strong> commence à +15&nbsp;%, une <strong>baisse nette</strong> à
            −15&nbsp;%. On compte en moyenne deux hausses nettes par semaine, et parfois aucune.
          </p>
          <p>
            Pourquoi pas la variation du prix médian national ? Parce que les régions présentes
            changent d&apos;un bulletin à l&apos;autre. Si une région chère manque il y a 4 semaines
            et revient cette semaine, le prix médian monte sans qu&apos;aucun prix n&apos;ait bougé.
            Comparer chaque région à elle-même évite ce piège.
          </p>

          <h2 id="limites">
            <MotsReveles texte="Limites connues" />
          </h2>
          <ul>
            <li>
              Le prix moyen publié n&apos;est pas le milieu entre le minimum et le maximum : ce
              n&apos;est vrai que dans 53&nbsp;% des cas. C&apos;est sans doute une moyenne des
              relevés de la semaine.
            </li>
            <li>
              Deux bulletins (semaines du 4 mai et du 23 novembre 2026) sont écartés : une bordure
              manque dans le PDF, et un prix serait lu comme une partie du nom du produit.
            </li>
            <li>
              Certains prix publiés semblent faux, par exemple un maximum dix fois trop élevé. Ils
              sont marqués douteux, pas corrigés.
            </li>
            <li>
              Une alerte dit qu&apos;un prix a monté. Elle ne dit pas pourquoi.
            </li>
          </ul>

          <h2>
            <MotsReveles texte="Réutiliser les données" />
          </h2>
          <p>
            Les prix appartiennent à l&apos;OCPV. Le portail autorise leur réutilisation non
            commerciale, en citant la source et en signalant les calculs dérivés (
            <a href={CONDITIONS_URL}>conditions d&apos;utilisation</a>). Un usage commercial demande
            une autorisation écrite. Les variations, les alertes et les marques « douteux » sont des
            calculs de l&apos;Observatoire, pas des chiffres officiels.
          </p>
          <p>
            Pour citer : « Source : OCPV, bulletins hebdomadaires des prix ; calculs de
            l&apos;Observatoire des prix ». Les données sont aussi disponibles par{" "}
            <Link href="/api">l&apos;API et en CSV</Link>.
          </p>

          <h2>
            <MotsReveles texte="Code et tests" />
          </h2>
          <p>
            Tout le traitement est public, de la lecture des PDF au calcul des alertes :{" "}
            <a href={DEPOT_URL}>dépôt GitHub</a>. Chaque cas difficile rencontré dans un vrai
            bulletin est couvert par un test.
          </p>
        </div>
      </div>
    </TransitionPage>
  );
}
