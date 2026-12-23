import type { Metadata } from "next";
import { TitrePage } from "@/components/TitrePage";
import { TransitionPage } from "@/components/TransitionPage";
import { API_DOCS_URL, API_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "API et téléchargements",
  description:
    "Une API publique et gratuite, en JSON ou en CSV, pour les prix alimentaires de Côte d'Ivoire : historique, comparaison entre régions, alertes.",
  alternates: { canonical: "/api" },
};

const ADRESSES = [
  { chemin: "/produits/", role: "Liste des produits, avec leur identifiant (slug)." },
  { chemin: "/regions/", role: "Liste des régions et districts." },
  { chemin: "/semaines/", role: "Toutes les semaines, y compris celles sans bulletin." },
  { chemin: "/prix/?produit=&region=&du=&au=", role: "Historique des prix. Ajouter &format=csv pour un fichier." },
  { chemin: "/comparaison/?produit=&semaine=", role: "Toutes les régions pour une semaine, de la moins chère à la plus chère." },
  { chemin: "/tendances/?semaine=", role: "Variation nationale de chaque produit sur 4 semaines." },
  { chemin: "/alertes/?semaine=", role: "Hausses régionales d'au moins 25 % sur 4 semaines." },
  { chemin: "/sante/", role: "Date du dernier bulletin et retard éventuel." },
] as const;

export default function PageApi() {
  const exemple = `${API_URL}/tendances/?semaine=2026-11-30`;
  return (
    <TransitionPage>
      <div className="mx-auto max-w-[1200px] px-5 pb-24 sm:px-8">
        <TitrePage surtitre="API et téléchargements" titre="Les données, en libre accès">
          <p>
            Sans compte ni clé, en JSON ou en CSV. Chaque réponse rappelle la source et précise que
            les variations sont nos calculs.
          </p>
        </TitrePage>

        <div className="apparait mt-6 flex flex-wrap gap-3 [--delai:.3s]">
          <a href={API_DOCS_URL} className="flex h-12 items-center rounded-full bg-encre px-6 font-semibold text-carte transition-opacity hover:opacity-85">
            Documentation interactive
          </a>
          <a href={`${API_URL}/prix/?produit=riz-local-blanchi&format=csv`} className="flex h-12 items-center rounded-full border border-axe px-6 font-semibold text-encre transition-colors hover:bg-voile">
            Exemple : le riz local en CSV
          </a>
        </div>

        <section aria-labelledby="adresses" className="mt-16">
          <h2 id="adresses" className="font-titre text-[30px] leading-tight font-[650] tracking-[-0.02em]">
            Les adresses
          </h2>
          <p className="mt-2 text-encre-2">
            Toutes commencent par <code className="rounded bg-voile px-1.5 py-0.5 text-[0.9em] text-encre">{API_URL}</code>
          </p>
          <div className="mt-6 overflow-hidden rounded-3xl bg-carte">
            <table className="w-full border-separate border-spacing-0 text-left text-[15px]">
              <thead>
                <tr className="text-xs font-semibold text-encre-2 max-sm:hidden">
                  <th scope="col" className="w-[44%] border-b border-filet px-6 py-4">Adresse</th>
                  <th scope="col" className="border-b border-filet px-6 py-4">Contenu</th>
                </tr>
              </thead>
              <tbody>
                {ADRESSES.map(({ chemin, role }, i) => (
                  <tr key={chemin} className="max-sm:grid">
                    <th scope="row" className={`px-6 py-3.5 font-mono text-[13px] font-medium break-all text-encre max-sm:border-0 max-sm:pt-4 max-sm:pb-1 ${i < ADRESSES.length - 1 ? "border-b border-filet" : ""}`}>
                      {chemin}
                    </th>
                    <td className={`px-6 py-3.5 text-encre-2 max-sm:pt-0 max-sm:pb-4 ${i < ADRESSES.length - 1 ? "border-b border-filet" : ""}`}>{role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="exemple" className="texte-long mt-4">
          <h2 id="exemple">Un exemple</h2>
          <p>Les variations nationales de la semaine du 30 novembre 2026 :</p>
          <pre className="overflow-x-auto rounded-2xl bg-encre p-5 text-[13px] leading-relaxed text-carte">
            <code className="!bg-transparent !p-0 !text-carte">{`curl "${exemple}"`}</code>
          </pre>
          <h2>Les règles</h2>
          <ul>
            <li>60 requêtes par minute et par adresse IP.</li>
            <li>Les réponses sont gardées une heure en cache : les données changent une fois par semaine.</li>
            <li>Les longues listes sont paginées (paramètres <code>page</code> et <code>taille</code>, 5&nbsp;000 lignes au plus).</li>
            <li>Un export CSV contient 20&nbsp;000 lignes au plus : au-delà, filtrez par produit, région ou période.</li>
            <li>Les prix douteux sont présents, avec <code>suspect: true</code>. Ils ne sont jamais corrigés.</li>
            <li>Réutilisation non commerciale, en citant l&apos;OCPV et en signalant nos calculs.</li>
          </ul>
        </section>
      </div>
    </TransitionPage>
  );
}
