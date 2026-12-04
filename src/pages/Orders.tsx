import { motion } from "motion/react";
import { ArrowRight, Clock, ReceiptText } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { accentFor } from "../components/Reveal";
import { EmptyState, PageLoader, StatusBadge } from "../components/ui";
import { useToast } from "../context/ToastContext";
import { api } from "../lib/api";
import { inr, timeAgo } from "../lib/format";
import type { OrderSummary } from "../lib/types";

const FILTERS = [
  { id: "all", label: "All orders" },
  { id: "active", label: "In progress" },
  { id: "done", label: "Completed" },
];

export function Orders() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const { toast } = useToast();

  useEffect(() => {
    api<{ orders: OrderSummary[] }>("/orders")
      .then((data) => setOrders(data.orders))
      .catch(() => toast("Couldn't load your orders.", "error"))
      .finally(() => setLoading(false));
  }, [toast]);

  const visible = useMemo(() => {
    if (filter === "active") {
      return orders.filter((order) =>
        ["placed", "confirmed", "preparing", "out_for_delivery"].includes(order.status),
      );
    }
    if (filter === "done") {
      return orders.filter((order) => ["delivered", "cancelled"].includes(order.status));
    }
    return orders;
  }, [orders, filter]);

  if (loading) return <PageLoader label="Fetching your orders" />;

  const activeCount = orders.filter((order) =>
    ["placed", "confirmed", "preparing", "out_for_delivery"].includes(order.status),
  ).length;

  return (
    <div className="mx-auto max-w-4xl px-5 py-10 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-ember">Your history</p>
          <h1 className="mt-2 font-display text-4xl leading-tight">Orders & tracking</h1>
          <p className="mt-2 text-sm text-ink-soft">
            {activeCount > 0
              ? `${activeCount} order${activeCount > 1 ? "s" : ""} moving right now.`
              : "Everything you've ordered, with a live trail for each one."}
          </p>
        </div>
        <Link to="/restaurants" className="btn btn-ghost px-4 py-2.5 text-sm">
          Order again
        </Link>
      </div>

      <div className="mt-6 flex gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            onClick={() => setFilter(item.id)}
            className={`rounded-full px-4 py-2 text-xs font-bold transition ${
              filter === item.id
                ? "bg-ink text-cream"
                : "border border-line bg-white text-ink-soft hover:border-ember"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            emoji="🍱"
            title={orders.length === 0 ? "No orders yet" : "Nothing in this filter"}
            body={
              orders.length === 0
                ? "Your first order is one tap away — the kitchens are already cooking."
                : "Try a different filter to see your order history."
            }
            action={
              <Link to="/restaurants" className="btn btn-primary px-5 py-2.5 text-sm">
                Browse restaurants <ArrowRight className="size-4" />
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-8 space-y-3">
          {visible.map((order, index) => (
            <motion.div
              key={order.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
            >
              <Link
                to={`/orders/${order.id}`}
                className="card group flex flex-col gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-lift sm:flex-row sm:items-center"
              >
                <span
                  className={`grid size-14 shrink-0 place-items-center rounded-2xl text-2xl ${accentFor(
                    order.store_cuisine === "Japanese"
                      ? "ocean"
                      : order.store_cuisine === "Healthy"
                        ? "herb"
                        : order.store_cuisine === "Italian"
                          ? "sun"
                          : "spice",
                  )}`}
                >
                  {order.store_emoji ?? "🍽️"}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate font-bold">{order.store_name}</h3>
                    <StatusBadge status={order.status} />
                  </div>
                  <p className="mt-1 text-xs text-ink-soft">
                    {order.code} · {order.item_count} item{order.item_count === 1 ? "" : "s"} ·{" "}
                    {timeAgo(order.created_at)}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <span className="font-display text-xl">{inr(order.total)}</span>
                  <span className="flex items-center gap-1 text-xs font-bold text-ember">
                    {["placed", "confirmed", "preparing", "out_for_delivery"].includes(order.status)
                      ? "Track live"
                      : "View details"}
                    <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      )}

      <div className="mt-8 flex items-center gap-2 rounded-2xl border border-line bg-white/60 px-4 py-3 text-[11px] text-ink-soft">
        <ReceiptText className="size-4 shrink-0" />
        Order records are append-only. Need help with an old order? Email help@foodiescart.test with
        the order code.
        <Clock className="ml-auto size-3.5 shrink-0" />
      </div>
    </div>
  );
}
