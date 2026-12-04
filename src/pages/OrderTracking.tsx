import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  Bike,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  ShieldCheck,
  Timer,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { OrderTracker } from "../components/OrderTracker";
import { accentFor } from "../components/Reveal";
import { Button, Modal, PageLoader, StatusBadge } from "../components/ui";
import { useToast } from "../context/ToastContext";
import { api, ApiError } from "../lib/api";
import { etaText, inr, PAYMENT_LABELS, remainingMinutes, shortDate, STATUS_META } from "../lib/format";
import type { Order } from "../lib/types";

const ACTIVE = ["placed", "confirmed", "preparing", "out_for_delivery"];

export function OrderTracking() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [tick, setTick] = useState(0);
  const { toast } = useToast();
  const justPlaced = params.get("placed") === "1";

  const load = async (silent = false) => {
    try {
      const data = await api<{ order: Order }>(`/orders/${id}`);
      setOrder(data.order);
      setError(null);
    } catch (err) {
      if (!silent) setError(err instanceof ApiError ? err.message : "Couldn't load this order.");
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    const interval = window.setInterval(() => void load(true), 7000);
    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    const interval = window.setInterval(() => setTick((value) => value + 1), 30_000);
    return () => window.clearInterval(interval);
  }, []);

  const eta = useMemo(() => {
    if (!order) return null;
    const remaining = remainingMinutes(order.created_at, order.eta_minutes);
    return { remaining, arrival: etaText(order.created_at, order.eta_minutes) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, tick]);

  const cancelOrder = async () => {
    setCancelling(true);
    try {
      const data = await api<{ order: Order }>(`/orders/${order!.id}/cancel`, { method: "POST" });
      setOrder(data.order);
      setCancelOpen(false);
      toast("Order cancelled. You won't be charged.");
    } catch (err) {
      toast(err instanceof ApiError ? err.message : "Couldn't cancel this order.", "error");
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <PageLoader label="Loading your order" />;

  if (error || !order) {
    return (
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <p className="text-5xl">🔎</p>
        <h1 className="mt-4 font-display text-3xl">Order not found</h1>
        <p className="mt-2 text-sm text-ink-soft">{error ?? "This order doesn't exist."}</p>
        <Link to="/orders" className="btn btn-primary mt-6 px-5 py-2.5 text-sm">
          Back to orders
        </Link>
      </div>
    );
  }

  const isActive = ACTIVE.includes(order.status);
  const canCancel = ["placed", "confirmed"].includes(order.status);

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 lg:py-12">
      <Link
        to="/orders"
        className="inline-flex items-center gap-2 text-xs font-bold text-ink-soft transition hover:text-ember"
      >
        <ArrowLeft className="size-3.5" /> All orders
      </Link>

      <AnimatePresence>
        {justPlaced && (
          <motion.div
            initial={{ opacity: 0, y: -10, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0 }}
            className="mt-4 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"
          >
            <CheckCircle2 className="size-5" />
            Order confirmed! {order.store_name} has been notified and will start cooking shortly.
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <span
            className={`grid size-16 place-items-center rounded-3xl text-3xl shadow-soft ${accentFor(
              "spice",
            )}`}
          >
            {order.store_emoji ?? "🍽️"}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-3xl leading-tight">{order.store_name}</h1>
              <StatusBadge status={order.status} />
            </div>
            <p className="mt-1 text-xs font-semibold text-ink-soft">
              {order.code} · placed {shortDate(order.created_at)} · {order.item_count ?? order.items?.length} items
            </p>
          </div>
        </div>

        {isActive && (
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 shadow-soft">
            <Timer className="size-5 text-ember" />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide text-ink-soft">
                {order.status === "out_for_delivery" ? "Arriving around" : "Estimated arrival"}
              </p>
              <p className="font-display text-xl leading-none">
                {eta?.remaining && eta.remaining > 0 ? `${eta.remaining} min` : eta?.arrival}
                <span className="ml-1.5 text-xs font-sans text-ink-soft">{eta?.arrival}</span>
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-7 grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <section className="card p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-xl">Live tracking</h2>
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-soft">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-ember/60" />
                <span className="relative inline-flex size-2 rounded-full bg-ember" />
              </span>
              Updates automatically
            </span>
          </div>

          <OrderTracker order={order} />

          {order.rider && order.status === "out_for_delivery" && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 flex items-center gap-3 rounded-2xl border border-violet-200 bg-violet-50 p-3.5"
            >
              <span className="grid size-11 place-items-center rounded-full bg-violet-600 text-white">
                <Bike className="size-5" />
              </span>
              <div className="flex-1">
                <p className="text-sm font-bold text-violet-900">{order.rider} is on the way</p>
                <p className="text-[11px] text-violet-700/80">Your rider has your order in a hot bag.</p>
              </div>
              <span className="grid size-9 place-items-center rounded-full border border-violet-300 text-violet-700">
                <Phone className="size-4" />
              </span>
            </motion.div>
          )}

          {order.status === "delivered" && (
            <div className="mt-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-semibold text-emerald-800">
              <CheckCircle2 className="size-5" /> Delivered by {order.rider ?? "your rider"}. Enjoy your
              meal!
            </div>
          )}
        </section>

        <aside className="space-y-5">
          <section className="card overflow-hidden">
            <div className="border-b border-line px-5 py-4">
              <h2 className="font-display text-xl">Your order</h2>
            </div>
            <div className="space-y-3 px-5 py-4">
              {order.items?.map((line) => (
                <div key={line.id} className="flex items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-10 place-items-center overflow-hidden rounded-lg bg-cream-2 text-lg">
                      {line.image ? (
                        <img src={line.image} alt={line.name} className="h-full w-full object-cover" />
                      ) : (
                        line.emoji
                      )}
                    </span>
                    <span className="font-semibold">
                      {line.name} <span className="text-ink-soft">× {line.qty}</span>
                    </span>
                  </div>
                  <span className="font-bold">{inr(line.price * line.qty)}</span>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-line px-5 py-4 text-sm">
              <div className="flex justify-between text-ink-soft">
                <span>Subtotal</span>
                <span className="font-semibold text-ink">{inr(order.subtotal)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-herb">
                  <span>Discount {order.coupon_code ? `(${order.coupon_code})` : ""}</span>
                  <span className="font-semibold">− {inr(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-ink-soft">
                <span>Delivery fee</span>
                <span className="font-semibold text-ink">{inr(order.delivery_fee)}</span>
              </div>
              <div className="flex justify-between text-ink-soft">
                <span>Taxes</span>
                <span className="font-semibold text-ink">{inr(order.tax)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-line pt-2.5">
                <span className="font-bold">Total</span>
                <span className="font-display text-2xl">{inr(order.total)}</span>
              </div>
              <p className="text-[11px] text-ink-soft">
                Paid via {PAYMENT_LABELS[order.payment_method] ?? order.payment_method}
              </p>
            </div>
          </section>

          <section className="card space-y-3 p-5 text-sm">
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 size-4 shrink-0 text-ember" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-ink-soft">
                  Delivering to
                </p>
                <p className="mt-0.5 text-xs leading-relaxed">{order.address}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Phone className="mt-0.5 size-4 shrink-0 text-ember" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-ink-soft">Contact</p>
                <p className="mt-0.5 text-xs">{order.phone}</p>
              </div>
            </div>
            {order.notes && (
              <div className="rounded-xl bg-cream-2 px-3 py-2 text-xs italic text-ink-soft">
                “{order.notes}”
              </div>
            )}
            <div className="flex items-center gap-1.5 border-t border-line pt-3 text-[11px] text-ink-soft">
              <ShieldCheck className="size-3.5 text-herb" /> Status changes are locked to the
              restaurant account.
            </div>
          </section>

          {canCancel && (
            <Button
              variant="ghost"
              className="w-full border-rose-200 text-rose-600 hover:border-rose-400"
              onClick={() => setCancelOpen(true)}
            >
              <XCircle className="size-4" /> Cancel order
            </Button>
          )}

          {isActive && (
            <p className="flex items-center gap-2 text-[11px] text-ink-soft">
              <Clock className="size-3.5" /> This page refreshes every few seconds — no need to
              reload.
            </p>
          )}
        </aside>
      </div>

      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel this order?">
        <p className="text-sm leading-relaxed text-ink-soft">
          {order.store_name} hasn't started cooking yet. Cancelling now means you won't be charged.
          This can't be undone once it's in the kitchen.
        </p>
        <div className="mt-5 flex gap-2">
          <Button variant="ghost" className="flex-1" onClick={() => setCancelOpen(false)}>
            Keep my order
          </Button>
          <Button
            className="flex-1 bg-rose-600 hover:bg-rose-700"
            loading={cancelling}
            onClick={cancelOrder}
          >
            Yes, cancel
          </Button>
        </div>
      </Modal>
    </div>
  );
}
