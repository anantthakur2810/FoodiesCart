import { motion } from "motion/react";
import { ArrowLeft, Bike, Clock, MapPin, ShoppingBag, Star } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { DishCard } from "../components/DishCard";
import { accentFor } from "../components/Reveal";
import { Button, EmptyState, PageLoader } from "../components/ui";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { inr } from "../lib/format";
import type { MenuItem, Store } from "../lib/types";

const CATEGORY_ORDER = ["Starters", "Burgers", "Biryani", "Pizza", "Ramen", "Salads", "Bowls", "Mains", "Pasta", "Breakfast", "Wraps", "Small plates", "Breads", "Sides", "Juices", "Drinks", "Desserts"];

export function StoreMenu() {
  const { id } = useParams();
  const [store, setStore] = useState<Store | null>(null);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [activeCategory, setActiveCategory] = useState("All");
  const [vegOnly, setVegOnly] = useState(false);
  const { count, subtotal, openCart } = useCart();
  const { toast } = useToast();

  useEffect(() => {
    let active = true;
    setLoading(true);
    api<{ store: Store; items: MenuItem[] }>(`/stores/${id}`)
      .then((data) => {
        if (!active) return;
        setStore(data.store);
        setItems(data.items);
      })
      .catch(() => active && setNotFound(true))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [id]);

  const categories = useMemo(() => {
    const set = new Set(items.map((item) => item.category));
    return ["All", ...Array.from(set).sort((a, b) => {
      const ai = CATEGORY_ORDER.indexOf(a);
      const bi = CATEGORY_ORDER.indexOf(b);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi) || a.localeCompare(b);
    })];
  }, [items]);

  const visible = items.filter(
    (item) =>
      (activeCategory === "All" || item.category === activeCategory) &&
      (!vegOnly || item.is_veg === 1),
  );

  if (loading) return <PageLoader label="Opening the menu" />;

  if (notFound || !store) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-20">
        <EmptyState
          emoji="🍽️"
          title="This kitchen isn't here"
          body="The restaurant may have closed or the link is wrong."
          action={
            <Link to="/restaurants" className="btn btn-primary px-5 py-2.5 text-sm">
              Browse restaurants
            </Link>
          }
        />
      </div>
    );
  }

  const grouped = activeCategory === "All" ? null : activeCategory;

  return (
    <div className="pb-28">
      <div className="mx-auto max-w-7xl px-5 pt-6">
        <Link
          to="/restaurants"
          className="inline-flex items-center gap-2 text-xs font-bold text-ink-soft transition hover:text-ember"
        >
          <ArrowLeft className="size-3.5" /> All restaurants
        </Link>
      </div>

      <div className="mx-auto mt-4 max-w-7xl px-5">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="relative overflow-hidden rounded-[2rem] border border-line bg-white shadow-soft"
        >
          <div className="relative h-40 overflow-hidden bg-cream-2 sm:h-56">
            {store.cover ? (
              <img src={store.cover} alt={`${store.name} food`} className="h-full w-full object-cover" />
            ) : (
              <div className={`h-full w-full ${accentFor(store.accent)}`} />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/10 to-transparent" />
            <div className="absolute bottom-4 left-5 flex items-center gap-3">
              <span className="grid size-12 place-items-center rounded-2xl bg-cream/95 text-2xl shadow-soft">
                {store.emoji}
              </span>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-cream/90">
                {store.cuisine} · {store.eta_minutes} min
              </p>
            </div>
            {store.discount_text && (
              <span className="absolute right-4 top-4 rounded-full bg-cream/95 px-3 py-1 text-[11px] font-extrabold text-ink">
                {store.discount_text}
              </span>
            )}
          </div>

          <div className="relative px-5 pb-5 pt-4 sm:px-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-3xl leading-tight sm:text-4xl">{store.name}</h1>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      store.is_open ? "bg-herb-soft text-herb" : "bg-rose-100 text-rose-700"
                    }`}
                  >
                    {store.is_open ? "Open" : "Closed"}
                  </span>
                </div>
                <p className="mt-1 text-sm text-ink-soft">
                  {store.cuisine} · {store.description}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-semibold text-ink-soft">
                  <span className="flex items-center gap-1">
                    <Star className="size-3.5 fill-saffron text-saffron" /> {store.rating.toFixed(1)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="size-3.5" /> {store.eta_minutes} min
                  </span>
                  <span className="flex items-center gap-1">
                    <Bike className="size-3.5" /> {inr(store.delivery_fee)} delivery
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3.5" /> {store.address}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl bg-cream-2 px-4 py-3 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wide text-ink-soft">
                  Minimum order
                </p>
                <p className="font-display text-2xl leading-none">{inr(store.min_order)}</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="sticky top-[70px] z-30 mt-6 border-y border-line bg-cream/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-3 overflow-x-auto px-5 py-3">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
                activeCategory === category
                  ? "bg-ink text-cream"
                  : "border border-line bg-white text-ink-soft hover:border-ember"
              }`}
            >
              {category}
            </button>
          ))}
          <span className="mx-1 h-5 w-px shrink-0 bg-line" />
          <button
            onClick={() => setVegOnly((value) => !value)}
            className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold transition ${
              vegOnly ? "border-herb bg-herb text-white" : "border-line bg-white text-ink-soft"
            }`}
          >
            <span className={`grid size-3 place-items-center rounded-[3px] border ${vegOnly ? "border-white" : "border-herb"}`}>
              <span className={`size-1.5 rounded-full ${vegOnly ? "bg-white" : "bg-herb"}`} />
            </span>
            Veg only
          </button>
        </div>
      </div>

      <div className="mx-auto mt-6 max-w-7xl px-5">
        {!store.is_open && (
          <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
            {store.name} is closed right now — you can browse the menu, but orders reopen when they
            are back.
          </div>
        )}

        {visible.length === 0 ? (
          <EmptyState
            emoji="🥬"
            title="Nothing in this filter"
            body="Try another category or turn off the veg-only filter."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {visible.map((item, index) => (
              <DishCard key={item.id} item={item} store={store} index={index} />
            ))}
          </div>
        )}

        {grouped === null && (
          <p className="mt-8 text-center text-xs text-ink-soft">
            All prices include restaurant charges. Taxes and delivery are shown at checkout.
          </p>
        )}
      </div>

      {count > 0 && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-cream/95 px-5 py-3 backdrop-blur-xl"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-ember text-white">
                <ShoppingBag className="size-5" />
              </span>
              <div>
                <p className="text-xs text-ink-soft">
                  {count} item{count > 1 ? "s" : ""} · {store.name}
                </p>
                <p className="text-sm font-extrabold">{inr(subtotal)}</p>
              </div>
            </div>
            <Button onClick={openCart} size="md" className="px-6">
              View cart
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}
