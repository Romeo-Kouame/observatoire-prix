/** Trois colonnes de prix, la dernière en hausse. */
export function Logo({ taille = 30 }: { taille?: number }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 30 30" aria-hidden="true">
      <rect x="3" y="15" width="6" height="12" rx="2" fill="var(--encre)" />
      <rect x="12" y="9" width="6" height="18" rx="2" fill="var(--encre)" />
      <rect x="21" y="3" width="6" height="24" rx="2" fill="var(--hausse)" />
    </svg>
  );
}
