import type { ReactNode } from "react";

/** Note sur fond chaud : une information à lire avant les chiffres. */
export function Bandeau({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto mt-6 max-w-[1200px] px-5 sm:px-8">
      <div
        role="note"
        className="apparait flex items-start gap-3.5 rounded-[14px] bg-note px-5 py-4 text-[15px] leading-[1.55]"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" className="mt-0.5 flex-none fill-none stroke-encre stroke-2 [stroke-linecap:round]">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 7.5v.5" />
        </svg>
        <p className="text-pretty">{children}</p>
      </div>
    </div>
  );
}
