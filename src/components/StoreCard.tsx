import { motion } from "motion/react";
import { Bike, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { inr } from "../lib/format";
import type { Store } from "../lib/types";
import { accentFor } from "./Reveal";

export function StoreCard({ store, index = 0 }: { store: Store; index?: number }) {
  const open = store.is_open === 1;
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, delay: Math.min(index * 0.05, 0.3), ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -6 }}
    >
      <Link
        to={`/restaurants/${store.id}`}
        className="card group block overflow-hidden transition-shadow hover:shadow-lift"
      >
        <div className="relative h-44 overflow-hidden bg-cream-2">
          {store.cover ? (
            <img
              src={store.cover}
              alt={`${store.name} food`}
              loading="lazy"
              className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
            />
          ) : (
            <div className={`h-full w-full ${accentFor(store.accent)}`} />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent" />

          {store.discount_text && (
            <span className="absolute left-3 top-3 rounded-full bg-cream/95 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-ink shadow-sm">
              {store.discount_text}
            </span>
          )}

          <span
            className={`absolute right-3 top-3 rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${
              open ? "bg-white/90 text-herb" : "bg-ink/80 text-cream"
            }`}
          >
            {open ? "Open now" : "Closed"}
          </span>

          <motion.span
            aria-hidden
            className="absolute bottom-3 right-3 grid size-10 place-items-center rounded-full bg-cream/95 text-lg shadow-soft"
            whileHover={{ rotate: -8, scale: 1.06 }}
            transition={{ type: "spring", stiffness: 260, damping: 14 }}
          >
            {store.emoji}
          </motion.span>

          <span className="absolute bottom-3 left-4 rounded-full bg-ink/60 px-2.5 py-1 text-[10px] font-bold text-cream backdrop-blur">
            {store.cuisine}
          </span>
        </div>

        <div className="p-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-xl leading-tight transition group-hover:text-ember">
              {store.name}
            </h3>
            <span className="flex items-center gap-1 rounded-full bg-herb-soft px-2 py-0.5 text-[11px] font-bold text-herb">
              <Star className="size-3 fill-herb" /> {store.rating.toFixed(1)}
            </span>
          </div>
          <p className="mt-1 line-clamp-1 text-xs text-ink-soft">{store.address}</p>

          <div className="mt-3 flex items-center gap-3 border-t border-line pt-3 text-[11px] font-semibold text-ink-soft">
            <span className="flex items-center gap-1">
              <Bike className="size-3.5" /> {store.eta_minutes} min
            </span>
            <span className="text-line">|</span>
            <span>{inr(store.delivery_fee)} delivery</span>
            <span className="text-line">|</span>
            <span>Min {inr(store.min_order)}</span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
