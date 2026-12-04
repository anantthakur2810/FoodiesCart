import { motion } from "motion/react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Reveal } from "../components/Reveal";
import { StoreCard } from "../components/StoreCard";
import { EmptyState, Spinner } from "../components/ui";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import type { Store } from "../lib/types";

export function Restaurants() {
  const [params, setParams] = useSearchParams();
  const initialQuery = params.get("q") ?? "";
  const initialCuisine = params.get("cuisine") ?? "";
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(initialQuery);
  const [cuisine, setCuisine] = useState(initialCuisine);
  const [openOnly, setOpenOnly] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    const search = new URLSearchParams();
    if (initialQuery) search.set("q", initialQuery);
    if (initialCuisine) search.set("cuisine", initialCuisine);
    if (openOnly) search.set("open", "1");

    api<{ stores: Store[] }>(`/stores?${search.toString()}`)
      .then((data) => setStores(data.stores))
      .catch(() => toast("Couldn't load restaurants.", "error"))
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [initialQuery, initialCuisine, openOnly, toast]);

  const cuisines = useMemo(() => {
    const set = new Set(stores.map((store) => store.cuisine));
    return Array.from(set);
  }, [stores]);

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const next = new URLSearchParams();
    if (query.trim()) next.set("q", query.trim());
    if (cuisine) next.set("cuisine", cuisine);
    setParams(next);
  };

  const pickCuisine = (value: string) => {
    setCuisine(value);
    const next = new URLSearchParams();
    if (query.trim()) next.set("q", query.trim());
    if (value) next.set("cuisine", value);
    setParams(next);
  };

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 lg:py-14">
      <Reveal>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-ember">All kitchens</p>
        <h1 className="mt-2 font-display text-4xl leading-tight sm:text-5xl">
          What are you in the mood for?
        </h1>
        <p className="mt-3 max-w-xl text-sm text-ink-soft">
          {loading ? "Finding kitchens…" : `${stores.length} restaurants delivering to your area right now.`}
        </p>
      </Reveal>

      <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center">
        <form
          onSubmit={submitSearch}
          className="flex flex-1 items-center gap-2 rounded-full border border-line bg-white p-1.5 shadow-soft focus-within:border-ember/50"
        >
          <span className="pl-3 text-ink-soft">
            <Search className="size-4.5" />
          </span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by restaurant, cuisine or dish…"
            className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-ink-soft/60"
            aria-label="Search restaurants"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="rounded-full p-1 text-ink-soft hover:bg-cream-2"
              aria-label="Clear search"
            >
              <X className="size-3.5" />
            </button>
          )}
          <button type="submit" className="btn btn-dark px-5 py-2.5 text-sm">
            Search
          </button>
        </form>

        <button
          onClick={() => setOpenOnly((value) => !value)}
          className={`flex items-center justify-center gap-2 rounded-full border px-4 py-3 text-sm font-semibold transition ${
            openOnly
              ? "border-herb bg-herb text-white"
              : "border-line bg-white text-ink-soft hover:border-ember/40"
          }`}
        >
          <SlidersHorizontal className="size-4" />
          Open now
        </button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          onClick={() => pickCuisine("")}
          className={`chip transition ${
            cuisine === "" ? "border-ink bg-ink text-cream" : "bg-white hover:border-ember"
          }`}
        >
          Everything
        </button>
        {cuisines.map((item) => (
          <button
            key={item}
            onClick={() => pickCuisine(item)}
            className={`chip transition ${
              cuisine === item ? "border-ink bg-ink text-cream" : "bg-white hover:border-ember"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-10 flex flex-col items-center gap-3 text-sm text-ink-soft">
          <Spinner className="size-6" /> Loading kitchens…
        </div>
      ) : stores.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            emoji="🔍"
            title="No kitchens match that"
            body="Try a different cuisine, clear your filters, or search for a dish like 'biryani'."
            action={
              <button
                onClick={() => {
                  setQuery("");
                  setCuisine("");
                  setOpenOnly(false);
                  setParams(new URLSearchParams());
                }}
                className="btn btn-primary px-5 py-2.5 text-sm"
              >
                Clear filters
              </button>
            }
          />
        </div>
      ) : (
        <motion.div layout className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {stores.map((store, index) => (
            <StoreCard key={store.id} store={store} index={index} />
          ))}
        </motion.div>
      )}
    </div>
  );
}
