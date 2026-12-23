import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TransitionPage } from "@/components/TransitionPage";
import { SqueletteSemaine } from "@/components/accueil/SqueletteSemaine";
import { VueSemaine } from "@/components/accueil/VueSemaine";
import { chargerSemaine, lireCalendrierSemaines } from "@/lib/accueil";
import { dateLongue } from "@/lib/format";
import { semaineParDefaut } from "@/lib/semaines";

const FORMAT_DATE = /^\d{4}-\d{2}-\d{2}$/;

// Une page par semaine, que l'on peut partager. Seule la semaine par défaut est construite au
// build ; les autres le sont à la première visite, puis gardées en cache (ISR).
export async function generateStaticParams() {
  const calendrier = await lireCalendrierSemaines();
  const semaine = semaineParDefaut(calendrier) ?? calendrier.dernierBulletin;
  // Next.js exige au moins une valeur ; sans aucune semaine, l'adresse finit en 404.
  return [{ date: semaine ?? "aucune" }];
}

export async function generateMetadata({ params }: PageProps<"/semaines/[date]">): Promise<Metadata> {
  const { date } = await params;
  if (!FORMAT_DATE.test(date)) return {};
  // La semaine par défaut est aussi l'accueil : une seule adresse pour les moteurs.
  const defaut = semaineParDefaut(await lireCalendrierSemaines());
  return {
    title: `Semaine du ${dateLongue(date)}`,
    alternates: { canonical: date === defaut ? "/" : `/semaines/${date}` },
    description: `Les hausses et les baisses des prix alimentaires en Côte d'Ivoire sur les 4 semaines qui précèdent le ${dateLongue(date)}, d'après les bulletins de l'OCPV.`,
  };
}

async function Contenu({ params }: { params: PageProps<"/semaines/[date]">["params"] }) {
  const { date } = await params;
  if (!FORMAT_DATE.test(date)) notFound();
  const page = await chargerSemaine(date);
  if (!page) notFound();
  return <VueSemaine page={page} />;
}

export default function PageSemaine(props: PageProps<"/semaines/[date]">) {
  return (
    <TransitionPage>
      <Suspense fallback={<SqueletteSemaine />}>
        <Contenu params={props.params} />
      </Suspense>
    </TransitionPage>
  );
}
