import credits from "../data/photo-credits.json";

type Credit = { name: string; file: string; credit: string; license: string; source: string };

export function Credits() {
  const entries = credits as Credit[];

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 lg:py-14">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-ember">Image credits</p>
      <h1 className="mt-2 font-display text-4xl leading-tight">Food photography</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft">
        Every dish photo on FoodiesCart is downloaded from Wikimedia Commons and stored locally with
        the app. Each image remains under its own free licence (CC0, CC BY or CC BY-SA) — the
        photographer and licence are listed below, with a link to the original file.
      </p>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {entries.map((entry) => (
          <article key={`${entry.file}-${entry.name}`} className="card flex items-center gap-3 p-3">
            <img
              src={entry.file}
              alt={entry.name}
              loading="lazy"
              className="size-14 shrink-0 rounded-xl object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">{entry.name}</p>
              <p className="truncate text-[11px] text-ink-soft">{entry.credit}</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-ember">
                {entry.license}
                {entry.source && (
                  <a
                    href={entry.source}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-ink-soft underline decoration-line underline-offset-2 hover:text-ink"
                  >
                    source
                  </a>
                )}
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
