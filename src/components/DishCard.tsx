import { AnimatePresence, motion } from "motion/react";
import { Minus, Plus } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { inr } from "../lib/format";
import type { MenuItem, Store } from "../lib/types";

export function DishCard({
  item,
  store,
  index = 0,
}: {
  item: MenuItem;
  store: Store;
  index?: number;
}) {
  const { cart, addItem, setQty } = useCart();
  const { toast } = useToast();

  const line = cart.storeId === store.id ? cart.lines.find((l) => l.itemId === item.id) : undefined;
  const soldOut = item.is_available !== 1;

  const handleAdd = () => {
    const { startedNew } = addItem(store, item);
    if (startedNew) toast(`Started a fresh cart from ${store.name}`, "info");
    else toast(`${item.name} added to cart`);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-30px" }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.24) }}
      className={`card group relative flex gap-4 p-4 ${soldOut ? "opacity-60" : ""}`}
    >
      <div className="relative size-28 shrink-0 overflow-hidden rounded-2xl bg-cream-2">
        {item.image ? (
          <img
            src={item.image}
            alt={item.name}
            loading="lazy"
            className={`h-full w-full object-cover transition duration-500 ${soldOut ? "grayscale" : "group-hover:scale-105"}`}
          />
        ) : (
          <span aria-hidden className="grid h-full w-full place-items-center text-[44px]">
            {item.emoji}
          </span>
        )}
        {soldOut && (
          <span className="absolute inset-0 grid place-items-center bg-cream/70 text-[10px] font-extrabold uppercase tracking-wide text-ink-soft">
            Sold out
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span
            className={`grid size-3.5 place-items-center rounded-[3px] border ${
              item.is_veg ? "border-herb" : "border-rose-600"
            }`}
            title={item.is_veg ? "Vegetarian" : "Non-vegetarian"}
          >
            <span className={`size-1.5 rounded-full ${item.is_veg ? "bg-herb" : "bg-rose-600"}`} />
          </span>
          {item.is_popular === 1 && (
            <span className="rounded-full bg-saffron/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">
              Bestseller
            </span>
          )}
        </div>

        <h4 className="mt-1 truncate text-[15px] font-bold">{item.name}</h4>
        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-soft">{item.description}</p>

        <div className="mt-3 flex items-center justify-between">
          <span className="text-sm font-extrabold">{inr(item.price)}</span>

          {soldOut ? (
            <span className="text-[11px] font-semibold text-ink-soft">Unavailable</span>
          ) : line ? (
            <div className="flex items-center gap-1 rounded-full border border-ember/30 bg-ember-soft p-1">
              <button
                onClick={() => setQty(item.id, line.qty - 1)}
                className="grid size-6 place-items-center rounded-full bg-white text-ember-600 transition hover:bg-ember hover:text-white"
                aria-label={`Remove one ${item.name}`}
              >
                <Minus className="size-3" />
              </button>
              <AnimatePresence mode="popLayout">
                <motion.span
                  key={line.qty}
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.6, opacity: 0 }}
                  className="w-5 text-center text-xs font-extrabold text-ember-600"
                >
                  {line.qty}
                </motion.span>
              </AnimatePresence>
              <button
                onClick={() => setQty(item.id, line.qty + 1)}
                className="grid size-6 place-items-center rounded-full bg-ember text-white transition hover:bg-ember-600"
                aria-label={`Add one ${item.name}`}
              >
                <Plus className="size-3" />
              </button>
            </div>
          ) : (
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={handleAdd}
              className="flex items-center gap-1 rounded-full bg-ink px-3.5 py-2 text-[11px] font-bold uppercase tracking-wide text-cream transition hover:bg-ember"
            >
              <Plus className="size-3.5" /> Add
            </motion.button>
          )}
        </div>
      </div>
    </motion.article>
  );
}
