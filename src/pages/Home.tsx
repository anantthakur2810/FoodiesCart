import { motion } from "motion/react";
import {
  ArrowRight,
  BadgeCheck,
  Bike,
  ClipboardCheck,
  Copy,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  UtensilsCrossed,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Reveal, accentFor } from "../components/Reveal";
import { StoreCard } from "../components/StoreCard";
import { Button, SectionHeading, Spinner } from "../components/ui";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { inr } from "../lib/format";
import type { Coupon, MenuItem, Store } from "../lib/types";

const CATEGORIES = [
  { label: "North Indian", emoji: "🍛" },
  { label: "American", emoji: "🍔" },
  { label: "Japanese", emoji: "🍜" },
  { label: "Healthy", emoji: "🥗" },
  { label: "Italian", emoji: "🍕" },
];

const MARQUEE = [
  "Dum biryani",
  "Smash burgers",
  "Tonkotsu ramen",
  "Wood-fired pizza",
  "Cold-pressed juice",
  "Butter chicken",
  "Katsu curry",
  "Tiramisu",
];

const STEPS = [
  {
    icon: Search,
    title: "Pick a kitchen",
    body: "Browse verified restaurants, filter by cuisine and check honest ratings.",
  },
  {
    icon: UtensilsCrossed,
    title: "Build your plate",
    body: "Add dishes, apply a coupon and see every rupee before you pay.",
  },
  {
    icon: ClipboardCheck,
    title: "Watch it cook",
    body: "The kitchen confirms, cooks and hands off — each step stamped live.",
  },
  {
    icon: Bike,
    title: "Track to your door",
    body: "Follow your rider with a live ETA, right up to the doorbell.",
  },
];

export function Home() {
  const [stores, setStores] = useState<Store[]>([]);
  const [popular, setPopular] = useState<MenuItem[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    let active = true;
    Promise.all([
      api<{ stores: Store[] }>("/stores"),
      api<{ items: MenuItem[] }>("/popular"),
      api<{ coupons: Coupon[] }>("/coupons"),
    ])
      .then(([s, p, c]) => {
        if (!active) return;
        setStores(s.stores);
        setPopular(p.items);
        setCoupons(c.coupons.slice(0, 3));
      })
      .catch(() => toast("Couldn't load the menu. Is the server running?", "error"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [toast]);

  const onSearch = (event: FormEvent) => {
    event.preventDefault();
    navigate(`/restaurants${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`);
  };

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast(`Coupon ${code} copied — paste it at checkout.`);
    } catch {
      toast(`Use code ${code} at checkout.`, "info");
    }
  };

  return (
    <div className="overflow-hidden">
      {/* ---------------------------------- hero --------------------------------- */}
      <section className="relative">
        <div className="pointer-events-none absolute -right-32 -top-40 size-[520px] rounded-full bg-ember/15 blur-3xl" />
        <div className="pointer-events-none absolute -left-40 top-64 size-[420px] rounded-full bg-saffron/20 blur-3xl" />

        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-16 pt-10 lg:grid-cols-[1.05fr_0.95fr] lg:pb-24 lg:pt-16">
          <div>
            <Reveal>
              <span className="chip">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-ember/60" />
                  <span className="relative inline-flex size-2 rounded-full bg-ember" />
                </span>
                5 kitchens live · delivering in 18–35 min
              </span>
            </Reveal>

            <Reveal delay={0.05}>
              <h1 className="mt-6 font-display text-[clamp(2.9rem,6.3vw,5rem)] leading-[0.93] tracking-[-0.03em]">
                Crave it.
                <br />
                Tap it.{" "}
                <span className="relative inline-block italic text-ember">
                  Track it.
                  <svg
                    viewBox="0 0 240 14"
                    className="absolute -bottom-2 left-0 w-full text-ember/50"
                    fill="none"
                    preserveAspectRatio="none"
                  >
                    <path d="M2 9c60-6 130-7 236-4" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
                  </svg>
                </span>
              </h1>
            </Reveal>

            <Reveal delay={0.12}>
              <p className="mt-6 max-w-md text-[15px] leading-relaxed text-ink-soft">
                Order from the kitchens your neighbourhood actually loves. Follow every step from the
                pan to your doorstep — with member-only coupons and prices verified on our server.
              </p>
            </Reveal>

            <Reveal delay={0.18}>
              <form
                onSubmit={onSearch}
                className="mt-8 flex max-w-md items-center gap-2 rounded-full border border-line bg-white p-1.5 shadow-soft focus-within:border-ember/50"
              >
                <span className="pl-3 text-ink-soft">
                  <Search className="size-4.5" />
                </span>
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search biryani, burgers, ramen…"
                  className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-ink-soft/60"
                  aria-label="Search restaurants"
                />
                <Button type="submit" size="sm" className="px-5">
                  Find food
                </Button>
              </form>
            </Reveal>

            <Reveal delay={0.24}>
              <div className="mt-8 flex flex-wrap items-center gap-6 text-xs font-semibold text-ink-soft">
                <span className="flex items-center gap-1.5">
                  <Star className="size-4 fill-saffron text-saffron" /> 4.7 average rating
                </span>
                <span className="flex items-center gap-1.5">
                  <Bike className="size-4" /> 18 min fastest delivery
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="size-4 text-herb" /> Secure checkout
                </span>
              </div>
            </Reveal>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <Reveal delay={0.15} y={30}>
              <div className="relative">
                <div className="absolute -inset-3 rotate-2 rounded-[2.5rem] border border-ember/25 bg-ember/10" />
                <div className="relative overflow-hidden rounded-[2rem] border border-line bg-cream-2 shadow-lift">
                  <img
                    src="/images/hero.jpg"
                    alt="A spread of biryani, burgers, ramen and fresh salads"
                    className="aspect-[4/5] w-full object-cover sm:aspect-[5/5]"
                    loading="eager"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-2xl bg-cream/95 px-4 py-3 backdrop-blur">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ember">
                        Live now
                      </p>
                      <p className="text-sm font-bold">Spice Route · Butter Chicken</p>
                    </div>
                    <span className="grid size-9 place-items-center rounded-full bg-ember text-white">
                      <ArrowRight className="size-4" />
                    </span>
                  </div>
                </div>

                <motion.div
                  animate={{ y: [0, -10, 0] }}
                  transition={{ repeat: Infinity, duration: 5.5, ease: "easeInOut" }}
                  className="absolute -left-4 top-8 rounded-2xl border border-line bg-white/95 p-3 shadow-lift backdrop-blur sm:-left-8"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-9 place-items-center rounded-xl bg-violet-100 text-violet-600">
                      <Bike className="size-4" />
                    </span>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wide text-ink-soft">
                        Order FC-8KD2
                      </p>
                      <p className="text-xs font-extrabold">Out for delivery</p>
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 w-40 overflow-hidden rounded-full bg-cream-2">
                    <motion.div
                      initial={{ width: "20%" }}
                      animate={{ width: ["20%", "78%", "64%", "82%"] }}
                      transition={{ repeat: Infinity, duration: 7, ease: "easeInOut" }}
                      className="h-full rounded-full bg-ember"
                    />
                  </div>
                </motion.div>

                <motion.div
                  animate={{ y: [0, 9, 0] }}
                  transition={{ repeat: Infinity, duration: 6.4, ease: "easeInOut" }}
                  className="absolute bottom-24 right-3 w-40 rounded-2xl border border-dashed border-ember/50 bg-white/95 p-3 shadow-lift"
                >
                  <p className="text-[10px] font-bold uppercase tracking-wide text-ember">Coupon</p>
                  <p className="font-display text-2xl leading-tight">20% off</p>
                  <p className="mt-1 inline-flex items-center gap-1 rounded-md bg-cream-2 px-1.5 py-0.5 text-[10px] font-bold tracking-wider">
                    WELCOME20 <Copy className="size-2.5" />
                  </p>
                </motion.div>

                <motion.div
                  animate={{ y: [0, -6, 0] }}
                  transition={{ repeat: Infinity, duration: 4.6, ease: "easeInOut" }}
                  className="absolute -right-2 top-6 flex items-center gap-1.5 rounded-full bg-herb px-3 py-1.5 text-[11px] font-bold text-white shadow-lift sm:right-2"
                >
                  <BadgeCheck className="size-3.5" /> Hygiene 4.9
                </motion.div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* -------------------------------- marquee -------------------------------- */}
      <div className="border-y border-line bg-plum py-3.5">
        <div className="flex w-max animate-marquee items-center gap-8 whitespace-nowrap">
          {[...MARQUEE, ...MARQUEE].map((word, index) => (
            <span
              key={`${word}-${index}`}
              className="flex items-center gap-8 text-xs font-bold uppercase tracking-[0.22em] text-cream/60"
            >
              {word}
              <span className="text-ember">✦</span>
            </span>
          ))}
        </div>
      </div>

      {/* -------------------------------- kitchens ------------------------------- */}
      <section className="mx-auto max-w-7xl px-5 py-16 lg:py-20">
        <Reveal>
          <SectionHeading
            eyebrow="Kitchens near you"
            title="Handpicked, hot and ready"
            subtitle="Every kitchen is verified and rated by real orders. Tap a restaurant to open its live menu."
            action={
              <Link
                to="/restaurants"
                className="group inline-flex items-center gap-2 text-sm font-bold text-ember"
              >
                See all restaurants
                <ArrowRight className="size-4 transition group-hover:translate-x-1" />
              </Link>
            }
          />
        </Reveal>

        <div className="mt-6 flex flex-wrap gap-2">
          {CATEGORIES.map((category) => (
            <Link
              key={category.label}
              to={`/restaurants?cuisine=${encodeURIComponent(category.label)}`}
              className="chip bg-white transition hover:border-ember hover:text-ink"
            >
              <span className="text-base">{category.emoji}</span>
              {category.label}
            </Link>
          ))}
        </div>

        {loading ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="card h-72 overflow-hidden">
                <div className="skeleton h-40 w-full" />
                <div className="space-y-3 p-4">
                  <div className="skeleton h-4 w-2/3 rounded-full" />
                  <div className="skeleton h-3 w-1/2 rounded-full" />
                  <div className="skeleton h-3 w-3/4 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {stores.slice(0, 6).map((store, index) => (
              <StoreCard key={store.id} store={store} index={index} />
            ))}
          </div>
        )}
      </section>

      {/* --------------------------------- popular ------------------------------- */}
      <section className="bg-cream-2/60 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-5">
          <Reveal>
            <SectionHeading
              eyebrow="Trending today"
              title="The dishes everyone is ordering"
              subtitle="Bestsellers from across the city — tap one to open its kitchen."
            />
          </Reveal>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(loading ? Array.from({ length: 4 }) : popular).map((item, index) =>
              item ? (
                <motion.div
                  key={(item as MenuItem).id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.05, duration: 0.45 }}
                >
                  <Link
                    to={`/restaurants/${(item as MenuItem).store_id}`}
                    className="group flex h-full flex-col rounded-3xl border border-line bg-white p-4 shadow-soft transition hover:-translate-y-1 hover:shadow-lift"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-cream-2">
                      {(item as MenuItem).image ? (
                        <img
                          src={(item as MenuItem).image!}
                          alt={(item as MenuItem).name}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                        />
                      ) : (
                        <span
                          className={`grid h-full w-full place-items-center text-6xl ${accentFor(
                            ["spice", "bbq", "ocean", "herb", "sun"][index % 5],
                          )}`}
                        >
                          {(item as MenuItem).emoji}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-3 text-sm font-bold">{(item as MenuItem).name}</h3>
                    <p className="text-[11px] text-ink-soft">{(item as MenuItem).store_name}</p>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <span className="text-sm font-extrabold">{inr((item as MenuItem).price)}</span>
                      <span className="flex items-center gap-1 text-[11px] font-semibold text-ink-soft">
                        <Star className="size-3 fill-saffron text-saffron" />
                        {(item as MenuItem).rating?.toFixed(1)}
                      </span>
                    </div>
                  </Link>
                </motion.div>
              ) : (
                <div key={index} className="skeleton h-64 rounded-3xl" />
              ),
            )}
          </div>
        </div>
      </section>

      {/* --------------------------------- offers -------------------------------- */}
      <section id="offers" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-16 lg:py-20">
        <Reveal>
          <SectionHeading
            eyebrow="Coupons & discounts"
            title="A little something off"
            subtitle="Tap a code to copy it, then paste it at checkout. Discounts stack on top of free delivery."
            action={
              <span className="flex items-center gap-2 text-xs font-semibold text-ink-soft">
                <Sparkles className="size-4 text-ember" /> Verified server-side
              </span>
            }
          />
        </Reveal>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {coupons.map((coupon, index) => (
            <Reveal key={coupon.id} delay={index * 0.07}>
              <div className="relative overflow-hidden rounded-3xl border border-line bg-white p-5 shadow-soft">
                <span className="absolute -left-3 top-1/2 size-6 -translate-y-1/2 rounded-full bg-cream-2/60 border-r border-line" />
                <span className="absolute -right-3 top-1/2 size-6 -translate-y-1/2 rounded-full bg-cream-2/60 border-l border-line" />
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-ember">
                      {coupon.type === "percent" ? "Percentage off" : "Flat discount"}
                    </p>
                    <p className="mt-2 font-display text-4xl leading-none">
                      {coupon.type === "percent" ? `${coupon.value}%` : inr(coupon.value)}
                      <span className="ml-1 text-lg text-ink-soft">off</span>
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-ink-soft">{coupon.description}</p>
                  </div>
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-ember-soft text-xl">
                    🎟️
                  </span>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-dashed border-line pt-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-ink-soft">
                      {coupon.min_order > 0 ? `Min order ${inr(coupon.min_order)}` : "No minimum"}
                    </p>
                    <p className="mt-1 rounded-md bg-cream-2 px-2 py-1 text-xs font-extrabold tracking-wider">
                      {coupon.code}
                    </p>
                  </div>
                  <button
                    onClick={() => copyCode(coupon.code)}
                    className="flex items-center gap-1.5 rounded-full border border-line px-3 py-2 text-[11px] font-bold transition hover:border-ember hover:text-ember"
                  >
                    <Copy className="size-3" /> Copy
                  </button>
                </div>
              </div>
            </Reveal>
          ))}
          {loading && [0, 1, 2].map((i) => <div key={i} className="skeleton h-56 rounded-3xl" />)}
        </div>
      </section>

      {/* ------------------------------- how it works ---------------------------- */}
      <section id="how" className="scroll-mt-24 bg-plum py-16 text-cream lg:py-24">
        <div className="mx-auto max-w-7xl px-5">
          <Reveal>
            <div className="max-w-2xl">
              <span className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-saffron">
                <span className="h-px w-6 bg-saffron" /> How it works
              </span>
              <h2 className="font-display text-3xl leading-tight sm:text-4xl md:text-[2.75rem]">
                From “I’m hungry” to “it’s here” in four taps.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-cream/60">
                Every status change is written to an append-only order log, so you always know exactly
                where your food is.
              </p>
            </div>
          </Reveal>

          <div className="relative mt-12 grid gap-6 md:grid-cols-4">
            <div className="absolute left-0 right-0 top-8 hidden border-t border-dashed border-white/15 md:block" />
            {STEPS.map((step, index) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1, duration: 0.5 }}
                className="relative"
              >
                <span className="relative z-10 grid size-16 place-items-center rounded-2xl border border-white/15 bg-white/5 text-saffron backdrop-blur">
                  <step.icon className="size-6" />
                  <span className="absolute -right-1.5 -top-1.5 grid size-6 place-items-center rounded-full bg-ember text-[10px] font-extrabold text-white">
                    {index + 1}
                  </span>
                </span>
                <h3 className="mt-5 text-base font-bold">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-cream/55">{step.body}</p>
              </motion.div>
            ))}
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-3">
            <Link to="/restaurants" className="btn btn-primary px-6 py-3 text-sm">
              Order something now <ArrowRight className="size-4" />
            </Link>
            <Link
              to="/partner"
              className="btn border border-white/20 px-6 py-3 text-sm text-cream hover:bg-white/10"
            >
              List your restaurant
            </Link>
          </div>
        </div>
      </section>

      {/* -------------------------------- security ------------------------------- */}
      <section className="mx-auto max-w-7xl px-5 py-16 lg:py-20">
        <Reveal>
          <SectionHeading
            eyebrow="Built to be trusted"
            title="Your account, your card, your address — locked down."
            subtitle="FoodiesCart isn't a demo that remembers your password in a text box. Sessions are hashed, prices are recalculated on the server and every order change is signed into a log."
            align="center"
          />
        </Reveal>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            {
              icon: Lock,
              title: "Hashed sessions & passwords",
              body: "Passwords use Argon2id hashing. Session tokens are stored as SHA-256 digests in HttpOnly cookies, never readable by scripts.",
              tone: "bg-ember-soft text-ember-600",
            },
            {
              icon: ShieldCheck,
              title: "Server-verified pricing",
              body: "Coupons, delivery fees and taxes are recalculated from the database on every order — your browser can't change what you pay.",
              tone: "bg-herb-soft text-herb",
            },
            {
              icon: ClipboardCheck,
              title: "Immutable order trail",
              body: "Only the restaurant can advance an order, one valid step at a time. Every status change is timestamped and auditable.",
              tone: "bg-amber-100 text-amber-700",
            },
          ].map((item, index) => (
            <Reveal key={item.title} delay={index * 0.07}>
              <div className="card h-full p-6">
                <span className={`grid size-12 place-items-center rounded-2xl ${item.tone}`}>
                  <item.icon className="size-5" />
                </span>
                <h3 className="mt-4 font-display text-xl">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{item.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ------------------------------- partner cta ----------------------------- */}
      <section className="mx-auto max-w-7xl px-5 pb-4">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] bg-ember px-7 py-12 text-white sm:px-12">
            <div className="absolute -right-10 -top-16 size-64 rounded-full bg-white/15 blur-2xl" />
            <div className="absolute -bottom-20 left-1/3 size-64 rounded-full bg-black/10 blur-2xl" />
            <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
              <div className="max-w-xl">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/70">
                  For restaurant owners
                </p>
                <h2 className="mt-3 font-display text-3xl leading-tight sm:text-4xl">
                  Run your kitchen. We’ll handle the hunger.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-white/80">
                  A dedicated store login, live order queue, one-tap status updates, menu editing and
                  your own coupon builder. No commissions on your first 50 orders.
                </p>
              </div>
              <Link
                to="/partner?tab=register"
                className="btn bg-white px-6 py-3.5 text-sm font-bold text-ink hover:bg-cream"
              >
                Open a store account <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
