import { all, one } from "./db.ts";
import { orderCode } from "./pricing.ts";

export function uniqueOrderCode(): Promise<string> {
  return (async () => {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const code = orderCode();
      if (!(await one("SELECT id FROM orders WHERE code = ?", code))) return code;
    }
    return `FC-${Date.now().toString(36).toUpperCase().slice(-6)}`;
  })();
}

export async function orderDetail(id: number) {
  const order = await one<any>(
    `SELECT o.*, s.name AS store_name, s.emoji AS store_emoji, s.cuisine AS store_cuisine,
            s.address AS store_address, s.phone AS store_phone, u.name AS customer_name, u.email AS customer_email
     FROM orders o
     JOIN stores s ON s.id = o.store_id
     JOIN users u ON u.id = o.user_id
     WHERE o.id = ?`,
    id,
  );
  if (!order) return null;
  const items = await all("SELECT id, item_id, name, emoji, image, price, qty FROM order_items WHERE order_id = ?", id);
  const events = await all(
    "SELECT id, status, note, created_at FROM order_events WHERE order_id = ? ORDER BY created_at ASC, id ASC",
    id,
  );
  return { ...order, items, events };
}

export const STATUS_NOTES: Record<string, string> = {
  placed: "Order placed. Waiting for the restaurant to confirm.",
  confirmed: "Restaurant confirmed your order.",
  preparing: "Your food is being cooked fresh.",
  out_for_delivery: "Rider picked up your order and is on the way.",
  delivered: "Delivered. Enjoy your meal!",
  cancelled: "Order cancelled.",
};
