/**
 * Cadre affiché pendant qu'une semaine encore jamais visitée se construit. Des blocs fixes,
 * sans clignotement : rien ne boucle sur ce site.
 */
export function SqueletteSemaine() {
  const bloc = "rounded-2xl bg-voile";
  return (
    <div aria-busy="true" aria-live="polite">
      <p className="sr-only">Chargement de la semaine…</p>
      <div className="border-y border-filet">
        <div className="mx-auto h-[52px] max-w-[1200px] px-5 sm:px-8" />
      </div>
      <div className="mx-auto flex max-w-[1200px] flex-col gap-10 px-5 pt-14 pb-24 sm:px-8">
        <div className={`${bloc} h-4 w-72`} />
        <div className={`${bloc} h-[clamp(100px,13vw,190px)] max-w-[720px]`} />
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`${bloc} h-28`} />
          ))}
        </div>
        <div className="h-[420px] rounded-[28px] bg-carte" />
      </div>
    </div>
  );
}
