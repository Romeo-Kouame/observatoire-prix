import Link from "next/link";
import { Suspense } from "react";
import { BoutonTheme } from "./BoutonTheme";
import { Logo } from "./Logo";
import { NavLiens, NavPrincipale } from "./NavPrincipale";
import { RepliEnTete } from "./RepliEnTete";

export function EnTete() {
  return (
    // Nommé pour rester immobile pendant les transitions entre pages (globals.css). Collé en
    // haut, il se replie quand on descend (RepliEnTete).
    <header
      className="en-tete sticky top-0 z-40 border-b border-filet bg-papier"
      style={{ viewTransitionName: "en-tete" }}
    >
      <RepliEnTete />
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-8 gap-y-2 px-5 py-4 sm:px-8">
        <Link href="/" className="flex items-center gap-3 text-encre">
          <Logo />
          <span className="flex flex-col">
            <span className="font-titre text-[19px] leading-tight font-bold tracking-[-0.01em]">
              Observatoire des prix
            </span>
            <span className="text-xs text-encre-2">Marchés vivriers de Côte d&apos;Ivoire</span>
          </span>
        </Link>
        <div className="order-last w-full sm:order-none sm:w-auto">
          <Suspense fallback={<NavLiens chemin={null} />}>
            <NavPrincipale />
          </Suspense>
        </div>
        <BoutonTheme />
      </div>
    </header>
  );
}
