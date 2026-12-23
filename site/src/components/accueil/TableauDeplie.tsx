import type { ReactNode } from "react";

/** Les chiffres d'un graphique, en tableau, dépliables sans changer de page. */
export function TableauDeplie({ resume, children }: { resume: string; children: ReactNode }) {
  return (
    <details className="group/tableau mt-2 border-t border-filet pt-3">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-1 text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
        <span aria-hidden="true" className="inline-block transition-transform duration-[250ms] group-open/tableau:rotate-90">
          ›
        </span>
        {resume}
      </summary>
      <div className="mt-3 overflow-x-auto">{children}</div>
    </details>
  );
}
