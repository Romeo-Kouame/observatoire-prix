import type { Metadata } from "next";
import { TitrePage } from "@/components/TitrePage";
import { TransitionPage } from "@/components/TransitionPage";
import { CONDITIONS_URL, DEPOT_URL, PORTAIL_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Mentions légales et confidentialité",
  description: "Qui publie ce site, qui l'héberge, d'où viennent les données et ce que le site fait (ou pas) de vos informations.",
  alternates: { canonical: "/mentions-legales" },
};

export default function MentionsLegales() {
  return (
    <TransitionPage>
      <div className="mx-auto max-w-[1200px] px-5 pb-24 sm:px-8">
        <TitrePage surtitre="Mentions légales" titre="Qui publie ce site" />
        <div className="texte-long">
          <h2>Éditeur</h2>
          <p>
            Site personnel et non commercial, publié par Romeo Kouame. Pour toute question ou pour
            signaler une erreur : <a href={`${DEPOT_URL}/issues`}>ouvrir un ticket sur GitHub</a>.
          </p>

          <h2>Hébergement</h2>
          <p>Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis.</p>

          <h2>Données</h2>
          <p>
            Les prix proviennent des bulletins de l&apos;Office d&apos;aide à la commercialisation
            des produits vivriers (OCPV), publiés sur le{" "}
            <a href={PORTAIL_URL}>portail de la Direction générale de l&apos;Économie</a>, qui en
            garde la propriété (<a href={CONDITIONS_URL}>conditions d&apos;utilisation</a>). Ce site
            n&apos;est pas un service officiel. Les variations, les alertes et les marques
            « douteux » sont nos calculs. Malgré les contrôles, une erreur reste possible :
            vérifiez un chiffre important dans le bulletin d&apos;origine.
          </p>

          <h2>Vos données</h2>
          <ul>
            <li>Pas de compte, pas de formulaire, pas de publicité.</li>
            <li>Aucun cookie n&apos;est déposé.</li>
            <li>
              Le choix du thème clair ou sombre reste dans votre navigateur (stockage local). Il
              n&apos;est jamais envoyé.
            </li>
            <li>
              Comme tout hébergeur, Vercel garde des journaux techniques (dont l&apos;adresse IP)
              pour la sécurité et le bon fonctionnement du service.
            </li>
          </ul>

          <h2>Polices</h2>
          <p>
            Bricolage Grotesque et Inter, sous licence SIL Open Font, servies depuis ce site.
          </p>
        </div>
      </div>
    </TransitionPage>
  );
}
