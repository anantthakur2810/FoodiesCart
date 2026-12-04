import type { OrderStatus } from "./types";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrFormatter2 = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function inr(value: number) {
  return inrFormatter.format(Math.round(value || 0));
}

export function inr2(value: number) {
  return Number.isInteger(value) ? inrFormatter.format(value) : inrFormatter2.format(value || 0);
}

export function timeAgo(ts: number) {
  const diff = Date.now() - ts;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr${hours > 1 ? "s" : ""} ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;
  return new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export function clockTime(ts: number) {
  return new Date(ts).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

export function shortDate(ts: number) {
  return new Date(ts).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export const STATUS_META: Record<
  OrderStatus,
  { label: string; short: string; tone: string; dot: string; step: number }
> = {
  placed: {
    label: "Order placed",
    short: "Placed",
    tone: "bg-amber-100 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
    step: 0,
  },
  confirmed: {
    label: "Restaurant confirmed",
    short: "Confirmed",
    tone: "bg-sky-100 text-sky-800 border-sky-200",
    dot: "bg-sky-500",
    step: 1,
  },
  preparing: {
    label: "In the kitchen",
    short: "Preparing",
    tone: "bg-orange-100 text-orange-800 border-orange-200",
    dot: "bg-orange-500",
    step: 2,
  },
  out_for_delivery: {
    label: "Out for delivery",
    short: "On the way",
    tone: "bg-violet-100 text-violet-800 border-violet-200",
    dot: "bg-violet-500",
    step: 3,
  },
  delivered: {
    label: "Delivered",
    short: "Delivered",
    tone: "bg-emerald-100 text-emerald-800 border-emerald-200",
    dot: "bg-emerald-500",
    step: 4,
  },
  cancelled: {
    label: "Cancelled",
    short: "Cancelled",
    tone: "bg-rose-100 text-rose-700 border-rose-200",
    dot: "bg-rose-500",
    step: -1,
  },
};

export const TRACK_STEPS: OrderStatus[] = [
  "placed",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "delivered",
];

export const PAYMENT_LABELS: Record<string, string> = {
  cod: "Cash on delivery",
  upi: "UPI",
  card: "Card",
};

export function etaText(createdAt: number, minutes: number) {
  const arrival = createdAt + minutes * 60_000;
  return clockTime(arrival);
}

export function remainingMinutes(createdAt: number, minutes: number) {
  return Math.max(0, Math.round((createdAt + minutes * 60_000 - Date.now()) / 60_000));
}
