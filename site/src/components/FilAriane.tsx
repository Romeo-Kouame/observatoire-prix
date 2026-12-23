import Link from "next/link";

/** Fil d'Ariane : Accueil › Produits › Gombo frais dioula. La dernière étape est la page courante. */
export function FilAriane({ etapes }: { etapes: { libelle: string; href?: string }[] }) {
  return (
    <nav aria-label="Fil d'Ariane" className="text-sm text-encre-2">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {etapes.map((e, k) => (
          <li key={e.libelle} className="flex items-center gap-2">
            {k > 0 ? <span aria-hidden="true">›</span> : null}
            {e.href ? (
              <Link href={e.href} className="inline-flex min-h-11 items-center transition-colors hover:text-encre">
                {e.libelle}
              </Link>
            ) : (
              <span aria-current="page" className="text-encre">
                {e.libelle}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
