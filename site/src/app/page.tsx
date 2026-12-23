import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TransitionPage } from "@/components/TransitionPage";
import { VueSemaine } from "@/components/accueil/VueSemaine";
import { chargerSemaine } from "@/lib/accueil";

// Titre et description : ceux du site (layout). /semaines/<semaine par défaut> pointe ici.
export const metadata: Metadata = { alternates: { canonical: "/" } };

// Page statique : construite au build, puis régénérée en arrière-plan au plus une fois par
// heure (profil « bulletin »). Les visiteurs ne font jamais attendre l'API.
export default async function Accueil() {
  const page = await chargerSemaine();
  if (!page) notFound();
  return (
    <TransitionPage>
      <VueSemaine page={page} />
    </TransitionPage>
  );
}
