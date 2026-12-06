import { HttpError } from "./validate.ts";
import { one } from "./db.ts";

export const round2 = (n: number) => Math.round(n * 100) / 100;

export type Coupon = {
  id: number;
  store_id: number | null;
  code: string;
  description: string;
  type: "percent" | "flat";
  value: number;
  min_order: number;
  max_discount: number | null;
  expires_at: number | null;
  usage_limit: number | null;
  used_count: number;
  is_active: number;
};

export const TAX_RATE = 0.05;

export function couponDiscount(coupon: Coupon, subtotal: number) {
  const raw = coupon.type === "percent" ? (subtotal * coupon.value) / 100 : coupon.value;
  const capped = coupon.max_discount != null ? Math.min(raw, coupon.max_discount) : raw;
  return round2(Math.max(0, Math.min(capped, subtotal)));
}

/** Loads and validates a coupon for a given store. Throws HttpError with a friendly reason. */
export async function findCoupon(rawCode: string, storeId: number | null): Promise<Coupon> {
  const code = rawCode.trim().toUpperCase();
  if (!code) throw new HttpError(400, "Enter a coupon code.");
  const coupon = await one<Coupon>("SELECT * FROM coupons WHERE UPPER(code) = ?", code);
  if (!coupon) throw new HttpError(400, "We couldn't find that coupon code.");
  if (!coupon.is_active) throw new HttpError(400, "That coupon is no longer active.");
  if (coupon.expires_at && coupon.expires_at < Date.now())
    throw new HttpError(400, "That coupon has expired.");
  if (coupon.usage_limit != null && coupon.used_count >= coupon.usage_limit)
    throw new HttpError(400, "That coupon has already been fully redeemed.");
  if (coupon.store_id && storeId != null && coupon.store_id !== storeId)
    throw new HttpError(400, "That coupon isn't valid at this restaurant.");
  return coupon;
}

export function computeTotals(input: {
  subtotal: number;
  deliveryFee: number;
  discount: number;
}) {
  const subtotal = round2(input.subtotal);
  const discount = round2(Math.min(input.discount, subtotal));
  const tax = round2((subtotal - discount) * TAX_RATE);
  const deliveryFee = round2(input.deliveryFee);
  const total = round2(subtotal - discount + deliveryFee + tax);
  return { subtotal, discount, tax, deliveryFee, total };
}

export function orderCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `FC-${code}`;
}

export const riders = ["Aarav M.", "Neha K.", "Rohit S.", "Priya D.", "Kabir V.", "Sana R."];
