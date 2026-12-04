import { motion } from "motion/react";
import { Check, XCircle } from "lucide-react";
import { clockTime, STATUS_META, TRACK_STEPS } from "../lib/format";
import type { Order } from "../lib/types";

const DEFAULT_NOTE: Record<string, string> = {
  placed: "We received your order.",
  confirmed: "The restaurant confirmed your order.",
  preparing: "Your food is being cooked fresh.",
  out_for_delivery: "Your rider is on the way with your order.",
  delivered: "Delivered. Enjoy your meal!",
};

export function OrderTracker({ order }: { order: Order }) {
  const cancelled = order.status === "cancelled";
  const current = cancelled ? -1 : STATUS_META[order.status].step;
  const byStatus = new Map((order.events ?? []).map((event) => [event.status, event]));

  if (cancelled) {
    const event = byStatus.get("cancelled");
    return (
      <div className="rounded-3xl border border-rose-200 bg-rose-50 p-6">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-full bg-rose-100 text-rose-600">
            <XCircle className="size-5" />
          </span>
          <div>
            <p className="font-display text-xl text-rose-800">Order cancelled</p>
            <p className="text-xs text-rose-700/80">
              {event?.note ?? "This order was cancelled."}
              {event && ` · ${clockTime(event.created_at)}`}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ol className="relative">
      {TRACK_STEPS.map((status, index) => {
        const event = byStatus.get(status);
        const reached = index <= current;
        const active = index === current;
        return (
          <li key={status} className="relative flex gap-4 pb-7 last:pb-0">
            {index < TRACK_STEPS.length - 1 && (
              <span className="absolute left-[19px] top-11 h-[calc(100%-2.75rem)] w-0.5 overflow-hidden rounded-full bg-line">
                <motion.span
                  initial={{ height: 0 }}
                  animate={{ height: index < current ? "100%" : "0%" }}
                  transition={{ duration: 0.6, delay: 0.1 * index }}
                  className="block w-full bg-ember"
                />
              </span>
            )}

            <motion.span
              animate={{ scale: active ? [1, 1.08, 1] : 1 }}
              transition={active ? { repeat: Infinity, duration: 2.2 } : { duration: 0.2 }}
              className={`relative z-10 grid size-10 shrink-0 place-items-center rounded-full border-2 transition-colors ${
                reached
                  ? "border-ember bg-ember text-white"
                  : "border-line bg-white text-ink-soft/40"
              } ${active ? "pulse-ring" : ""}`}
            >
              {reached ? <Check className="size-4" strokeWidth={3} /> : <span className="text-[11px] font-bold">{index + 1}</span>}
            </motion.span>

            <div className="pt-1">
              <p className={`text-sm font-bold ${reached ? "text-ink" : "text-ink-soft/60"}`}>
                {STATUS_META[status].label}
              </p>
              <p className="mt-0.5 max-w-xs text-xs leading-relaxed text-ink-soft">
                {event?.note ?? (reached ? DEFAULT_NOTE[status] : "Waiting…")}
              </p>
              {event && (
                <p className="mt-1 text-[11px] font-semibold text-ember">{clockTime(event.created_at)}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
