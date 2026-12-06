import { Hono } from "hono";
import { z } from "zod";
import { currentUser, requireUser } from "../auth.ts";
import { all, one, run, transaction } from "../db.ts";
import { orderDetail, STATUS_NOTES, uniqueOrderCode } from "../orders-repo.ts";
import { computeTotals, couponDiscount, findCoupon, round2 } from "../pricing.ts";
import { HttpError, parse, readJson } from "../validate.ts";

export const orderRoutes = new Hono();

const placeOrderSchema = z.object({
  storeId: z.number().int().positive(),
  items: z
    .array(z.object({ itemId: z.number().int().positive(), qty: z.number().int().min(1).max(20) }))
    .min(1, "Your cart is empty.")
    .max(40),
  address: z.string().trim().min(10, "Enter a complete delivery address.").max(240),
  phone: z.string().trim().min(8, "Enter a contact number.").max(20),
  notes: z.string().trim().max(200).optional(),
  couponCode: z.string().trim().max(30).optional(),
  paymentMethod: z.enum(["cod", "card", "upi"]).default("cod"),
});

orderRoutes.post("/orders", requireUser, async (c) => {
  const user = (await currentUser(c))!;
  const body = parse(placeOrderSchema, await readJson(c));

  const store = await one<any>("SELECT * FROM stores WHERE id = ?", body.storeId);
  if (!store) throw new HttpError(404, "That restaurant doesn't exist.");
  if (!store.is_open) throw new HttpError(400, `${store.name} is closed right now. Try another kitchen.`);

  const lines: Array<{ item: any; qty: number }> = [];
  let subtotal = 0;
  for (const line of body.items) {
    const item = await one<any>(
      "SELECT id, name, emoji, image, price, is_available FROM menu_items WHERE id = ? AND store_id = ?",
      line.itemId,
      store.id,
    );
    if (!item) throw new HttpError(400, "One of your items is no longer on this menu.");
    if (!item.is_available) throw new HttpError(400, `${item.name} is sold out right now.`);
    subtotal += item.price * line.qty;
    lines.push({ item, qty: line.qty });
  }
  subtotal = round2(subtotal);

  if (subtotal < store.min_order) {
    throw new HttpError(
      400,
      `${store.name} has a minimum order of ₹${Math.round(store.min_order)}.`,
    );
  }

  let discount = 0;
  let couponCode: string | null = null;
  let coupon: any = null;
  if (body.couponCode) {
    coupon = await findCoupon(body.couponCode, store.id);
    if (subtotal < coupon.min_order) {
      throw new HttpError(400, `This coupon needs a subtotal of ₹${coupon.min_order}.`);
    }
    discount = couponDiscount(coupon, subtotal);
    couponCode = coupon.code;
  }

  const totals = computeTotals({
    subtotal,
    deliveryFee: store.delivery_fee,
    discount,
  });

  const now = Date.now();
  const code = await uniqueOrderCode();

  const orderId = await transaction(async (tx) => {
    const result = await tx.run(
      `INSERT INTO orders (code, user_id, store_id, status, subtotal, discount, delivery_fee, tax, total,
                           coupon_code, address, phone, notes, payment_method, eta_minutes, created_at, updated_at)
       VALUES (?, ?, ?, 'placed', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      code,
      user.id,
      store.id,
      totals.subtotal,
      totals.discount,
      totals.deliveryFee,
      totals.tax,
      totals.total,
      couponCode,
      body.address,
      body.phone,
      body.notes || null,
      body.paymentMethod,
      store.eta_minutes,
      now,
      now,
    );
    const createdId = Number(result.lastInsertRowid);

    for (const { item, qty } of lines) {
      await tx.run(
        "INSERT INTO order_items (order_id, item_id, name, emoji, image, price, qty) VALUES (?, ?, ?, ?, ?, ?, ?)",
        createdId,
        item.id,
        item.name,
        item.emoji,
        item.image ?? null,
        item.price,
        qty,
      );
    }

    await tx.run(
      "INSERT INTO order_events (order_id, status, note, created_at) VALUES (?, 'placed', ?, ?)",
      createdId,
      body.couponCode ? `${STATUS_NOTES.placed} Coupon ${couponCode} applied.` : STATUS_NOTES.placed,
      now,
    );

    if (coupon) {
      await tx.run("UPDATE coupons SET used_count = used_count + 1 WHERE id = ?", coupon.id);
    }

    return createdId;
  });

  return c.json({ order: await orderDetail(orderId) }, 201);
});

orderRoutes.get("/orders", requireUser, async (c) => {
  const user = (await currentUser(c))!;
  const orders = await all(
    `SELECT o.id, o.code, o.status, o.total, o.subtotal, o.discount, o.created_at, o.updated_at,
            s.name AS store_name, s.emoji AS store_emoji, s.cuisine AS store_cuisine,
            (SELECT COALESCE(SUM(qty), 0) FROM order_items i WHERE i.order_id = o.id) AS item_count
     FROM orders o JOIN stores s ON s.id = o.store_id
     WHERE o.user_id = ?
     ORDER BY o.created_at DESC
     LIMIT 50`,
    user.id,
  );
  return c.json({ orders });
});

orderRoutes.get("/orders/:id", requireUser, async (c) => {
  const user = (await currentUser(c))!;
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(404, "Order not found.");
  const order = await orderDetail(id);
  if (!order) throw new HttpError(404, "Order not found.");
  if (order.user_id !== user.id) throw new HttpError(403, "That order isn't yours.");
  return c.json({ order });
});

orderRoutes.post("/orders/:id/cancel", requireUser, async (c) => {
  const user = (await currentUser(c))!;
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(404, "Order not found.");
  const order = await one<any>("SELECT * FROM orders WHERE id = ?", id);
  if (!order) throw new HttpError(404, "Order not found.");
  if (order.user_id !== user.id) throw new HttpError(403, "That order isn't yours.");
  if (!["placed", "confirmed"].includes(order.status)) {
    throw new HttpError(409, "This order is already being prepared — call the restaurant to cancel.");
  }

  const now = Date.now();
  await run("UPDATE orders SET status = 'cancelled', updated_at = ? WHERE id = ?", now, id);
  await run(
    "INSERT INTO order_events (order_id, status, note, created_at) VALUES (?, 'cancelled', ?, ?)",
    id,
    "Cancelled by you. Any payment is refunded to the original method.",
    now,
  );
  return c.json({ order: await orderDetail(id) });
});
