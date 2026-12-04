import { Hono } from "hono";
import { z } from "zod";
import { currentStore, requireStore } from "../auth";
import { all, db, one, run } from "../db";
import { STATUS_NOTES } from "../orders-repo";
import { orderDetail } from "../orders-repo";
import { rateLimit } from "../ratelimit";
import { HttpError, parse, readJson } from "../validate";

export const storeRoutes = new Hono();

const NEXT_STATUS: Record<string, string[]> = {
  placed: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["out_for_delivery"],
  out_for_delivery: ["delivered"],
};

storeRoutes.get("/store/orders", requireStore, (c) => {
  const store = currentStore(c)!;
  const filter = c.req.query("filter") ?? "active";
  let where = "o.store_id = ?";
  if (filter === "active") where += " AND o.status IN ('placed','confirmed','preparing','out_for_delivery')";
  else if (filter === "completed") where += " AND o.status IN ('delivered','cancelled')";

  const orders = all(
    `SELECT o.id, o.code, o.status, o.total, o.subtotal, o.discount, o.delivery_fee, o.tax,
            o.address, o.phone, o.notes, o.payment_method, o.created_at, o.updated_at, o.rider,
            u.name AS customer_name,
            (SELECT COALESCE(SUM(qty), 0) FROM order_items i WHERE i.order_id = o.id) AS item_count
     FROM orders o JOIN users u ON u.id = o.user_id
     WHERE ${where}
     ORDER BY CASE o.status WHEN 'placed' THEN 0 WHEN 'confirmed' THEN 1 WHEN 'preparing' THEN 2
                            WHEN 'out_for_delivery' THEN 3 ELSE 4 END, o.created_at DESC
     LIMIT 100`,
    store.id,
  );
  return c.json({ orders });
});

storeRoutes.get("/store/orders/:id", requireStore, (c) => {
  const store = currentStore(c)!;
  const order = orderDetail(Number(c.req.param("id")));
  if (!order || order.store_id !== store.id) throw new HttpError(404, "Order not found.");
  return c.json({ order });
});

storeRoutes.patch("/store/orders/:id/status", requireStore, async (c) => {
  const store = currentStore(c)!;
  const id = Number(c.req.param("id"));
  const body = parse(
    z.object({
      status: z.enum(["confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"]),
      note: z.string().trim().max(160).optional(),
    }),
    await readJson(c),
  );

  const order = one<any>("SELECT * FROM orders WHERE id = ? AND store_id = ?", id, store.id);
  if (!order) throw new HttpError(404, "Order not found.");

  const allowed = NEXT_STATUS[order.status] ?? [];
  if (!allowed.includes(body.status)) {
    throw new HttpError(409, `You can't move this order from ${order.status.replace(/_/g, " ")} to ${body.status.replace(/_/g, " ")}.`);
  }

  const now = Date.now();
  const riders = ["Aarav M.", "Neha K.", "Rohit S.", "Priya D.", "Kabir V.", "Sana R."];
  const rider =
    body.status === "out_for_delivery"
      ? order.rider || riders[Math.floor(Math.random() * riders.length)]
      : order.rider;

  const note = body.note || STATUS_NOTES[body.status] || null;

  const commit = db.transaction(() => {
    run("UPDATE orders SET status = ?, rider = ?, updated_at = ? WHERE id = ?", body.status, rider, now, id);
    run(
      "INSERT INTO order_events (order_id, status, note, created_at) VALUES (?, ?, ?, ?)",
      id,
      body.status,
      note,
      now,
    );
  });
  commit();

  return c.json({ order: orderDetail(id) });
});

storeRoutes.get("/store/stats", requireStore, (c) => {
  const store = currentStore(c)!;
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const since = startOfDay.getTime();

  const today = one<{ orders: number; revenue: number }>(
    `SELECT COUNT(*) AS orders, COALESCE(SUM(total), 0) AS revenue
     FROM orders WHERE store_id = ? AND created_at >= ? AND status != 'cancelled'`,
    store.id,
    since,
  );
  const active = one<{ n: number }>(
    `SELECT COUNT(*) AS n FROM orders
     WHERE store_id = ? AND status IN ('placed','confirmed','preparing','out_for_delivery')`,
    store.id,
  );
  const allTime = one<{ orders: number; revenue: number }>(
    `SELECT COUNT(*) AS orders, COALESCE(SUM(total), 0) AS revenue
     FROM orders WHERE store_id = ? AND status = 'delivered'`,
    store.id,
  );
  const menu = one<{ items: number; sold_out: number }>(
    `SELECT COUNT(*) AS items, COALESCE(SUM(CASE WHEN is_available = 0 THEN 1 ELSE 0 END), 0) AS sold_out
     FROM menu_items WHERE store_id = ?`,
    store.id,
  );

  return c.json({
    stats: {
      todayOrders: today?.orders ?? 0,
      todayRevenue: today?.revenue ?? 0,
      activeOrders: active?.n ?? 0,
      deliveredOrders: allTime?.orders ?? 0,
      lifetimeRevenue: allTime?.revenue ?? 0,
      menuItems: menu?.items ?? 0,
      soldOut: menu?.sold_out ?? 0,
    },
  });
});

/* ---------------------------------- menu --------------------------------- */

storeRoutes.get("/store/menu", requireStore, (c) => {
  const store = currentStore(c)!;
  const items = all(
    `SELECT id, name, description, price, category, emoji, image, image_credit,
            is_veg, is_popular, is_available
     FROM menu_items WHERE store_id = ? ORDER BY category, name`,
    store.id,
  );
  return c.json({ items });
});

const menuSchema = z.object({
  name: z.string().trim().min(2, "Give the dish a name.").max(80),
  description: z.string().trim().max(240).default(""),
  price: z.number().min(1, "Price must be at least ₹1.").max(20000),
  category: z.string().trim().min(2).max(40).default("Mains"),
  emoji: z.string().trim().min(1).max(8).default("🍽️"),
  isVeg: z.boolean().default(false),
  isPopular: z.boolean().default(false),
  isAvailable: z.boolean().default(true),
});

storeRoutes.post("/store/menu", requireStore, async (c) => {
  const store = currentStore(c)!;
  const body = parse(menuSchema, await readJson(c));
  const result = run(
    `INSERT INTO menu_items (store_id, name, description, price, category, emoji, is_veg, is_popular, is_available, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    store.id,
    body.name,
    body.description,
    body.price,
    body.category,
    body.emoji,
    body.isVeg ? 1 : 0,
    body.isPopular ? 1 : 0,
    body.isAvailable ? 1 : 0,
    Date.now(),
  );
  return c.json(
    {
      item: one("SELECT * FROM menu_items WHERE id = ?", Number(result.lastInsertRowid)),
    },
    201,
  );
});

storeRoutes.patch("/store/menu/:id", requireStore, async (c) => {
  const store = currentStore(c)!;
  const id = Number(c.req.param("id"));
  const item = one("SELECT id FROM menu_items WHERE id = ? AND store_id = ?", id, store.id);
  if (!item) throw new HttpError(404, "Dish not found.");

  const body = parse(menuSchema.partial(), await readJson(c));
  run(
    `UPDATE menu_items SET
       name = COALESCE(?, name),
       description = COALESCE(?, description),
       price = COALESCE(?, price),
       category = COALESCE(?, category),
       emoji = COALESCE(?, emoji),
       is_veg = COALESCE(?, is_veg),
       is_popular = COALESCE(?, is_popular),
       is_available = COALESCE(?, is_available)
     WHERE id = ? AND store_id = ?`,
    body.name ?? null,
    body.description ?? null,
    body.price ?? null,
    body.category ?? null,
    body.emoji ?? null,
    body.isVeg == null ? null : body.isVeg ? 1 : 0,
    body.isPopular == null ? null : body.isPopular ? 1 : 0,
    body.isAvailable == null ? null : body.isAvailable ? 1 : 0,
    id,
    store.id,
  );
  return c.json({ item: one("SELECT * FROM menu_items WHERE id = ?", id) });
});

storeRoutes.delete("/store/menu/:id", requireStore, (c) => {
  const store = currentStore(c)!;
  run("DELETE FROM menu_items WHERE id = ? AND store_id = ?", Number(c.req.param("id")), store.id);
  return c.json({ ok: true });
});

/* --------------------------------- coupons -------------------------------- */

storeRoutes.get("/store/coupons", requireStore, (c) => {
  const store = currentStore(c)!;
  const coupons = all(
    `SELECT id, code, description, type, value, min_order, max_discount, expires_at, usage_limit,
            used_count, is_active
     FROM coupons WHERE store_id = ? OR store_id IS NULL
     ORDER BY store_id IS NULL, created_at DESC`,
    store.id,
  );
  return c.json({ coupons });
});

storeRoutes.post("/store/coupons", requireStore, async (c) => {
  rateLimit(`coupon-create:${currentStore(c)!.id}`, 20, 10 * 60_000);
  const store = currentStore(c)!;
  const body = parse(
    z.object({
      code: z
        .string()
        .trim()
        .min(3, "Codes need at least 3 characters.")
        .max(20)
        .regex(/^[A-Za-z0-9_-]+$/, "Use letters, numbers, dashes or underscores only."),
      description: z.string().trim().max(120).default(""),
      type: z.enum(["percent", "flat"]),
      value: z.number().min(1).max(10000),
      minOrder: z.number().min(0).max(10000).default(0),
      maxDiscount: z.number().min(1).max(10000).optional(),
      usageLimit: z.number().int().min(1).max(100000).optional(),
      daysValid: z.number().int().min(1).max(365).optional(),
    }),
    await readJson(c),
  );

  if (body.type === "percent" && body.value > 90) {
    throw new HttpError(400, "Percentage discounts can't exceed 90%.");
  }
  const code = body.code.toUpperCase();
  if (one("SELECT id FROM coupons WHERE code = ?", code)) {
    throw new HttpError(409, "That coupon code already exists.");
  }

  const result = run(
    `INSERT INTO coupons (store_id, code, description, type, value, min_order, max_discount, expires_at,
                          usage_limit, used_count, is_active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?)`,
    store.id,
    code,
    body.description || `${body.type === "percent" ? body.value + "% off" : "₹" + body.value + " off"}`,
    body.type,
    body.value,
    body.minOrder,
    body.maxDiscount ?? null,
    body.daysValid ? Date.now() + body.daysValid * 86_400_000 : null,
    body.usageLimit ?? null,
    Date.now(),
  );
  return c.json({ coupon: one("SELECT * FROM coupons WHERE id = ?", Number(result.lastInsertRowid)) }, 201);
});

storeRoutes.patch("/store/coupons/:id", requireStore, async (c) => {
  const store = currentStore(c)!;
  const id = Number(c.req.param("id"));
  const coupon = one<any>("SELECT * FROM coupons WHERE id = ? AND store_id = ?", id, store.id);
  if (!coupon) throw new HttpError(404, "Coupon not found.");
  const body = parse(z.object({ isActive: z.boolean() }), await readJson(c));
  run("UPDATE coupons SET is_active = ? WHERE id = ?", body.isActive ? 1 : 0, id);
  return c.json({ coupon: one("SELECT * FROM coupons WHERE id = ?", id) });
});
