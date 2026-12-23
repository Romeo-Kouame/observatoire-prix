import { notFound } from "next/navigation";
import { VueSemaine } from "@/components/accueil/VueSemaine";
import { chargerSemaine } from "@/lib/accueil";

// Page statique : construite au build, puis régénérée en arrière-plan au plus une fois par
// heure (profil « bulletin »). Les visiteurs ne font jamais attendre l'API.
export default async function Accueil() {
  const page = await chargerSemaine();
  if (!page) notFound();
  return <VueSemaine page={page} />;
}
