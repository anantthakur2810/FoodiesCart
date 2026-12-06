import { Hono } from "hono";
import { z } from "zod";
import { all, one, publicStore } from "../db.ts";
import { rateLimit } from "../ratelimit.ts";
import { couponDiscount, findCoupon, round2 } from "../pricing.ts";
import { parse, readJson } from "../validate.ts";

export const catalogRoutes = new Hono();

catalogRoutes.get("/stores", async (c) => {
  const q = (c.req.query("q") ?? "").trim().toLowerCase();
  const cuisine = (c.req.query("cuisine") ?? "").trim();
  const openOnly = c.req.query("open") === "1";

  let sql = `
    SELECT s.id, s.name, s.cuisine, s.description, s.address, s.emoji, s.cover, s.accent, s.rating,
           s.eta_minutes, s.delivery_fee, s.min_order, s.is_open, s.discount_text,
           (SELECT COUNT(*) FROM menu_items m WHERE m.store_id = s.id AND m.is_available = 1) AS item_count
    FROM stores s WHERE 1 = 1`;
  const params: any[] = [];

  if (q) {
    sql += " AND (LOWER(s.name) LIKE ? OR LOWER(s.cuisine) LIKE ? OR LOWER(s.description) LIKE ?)";
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (cuisine) {
    sql += " AND s.cuisine = ?";
    params.push(cuisine);
  }
  if (openOnly) sql += " AND s.is_open = 1";
  sql += " ORDER BY s.rating DESC, s.name ASC";

  return c.json({ stores: await all(sql, ...params) });
});

catalogRoutes.get("/cuisines", async (c) => {
  const rows = await all<{ cuisine: string }>(
    "SELECT DISTINCT cuisine FROM stores ORDER BY cuisine",
  );
  return c.json({ cuisines: rows.map((r) => r.cuisine) });
});

catalogRoutes.get("/stores/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return c.json({ error: "That restaurant doesn't exist." }, 404);
  }
  const store = await one(
    `SELECT id, name, cuisine, description, address, emoji, cover, accent, rating, eta_minutes,
            delivery_fee, min_order, is_open, discount_text
     FROM stores WHERE id = ?`,
    id,
  );
  if (!store) return c.json({ error: "That restaurant doesn't exist." }, 404);
  const items = await all(
    `SELECT id, store_id, name, description, price, category, emoji, image, image_credit,
            is_veg, is_popular, is_available
     FROM menu_items WHERE store_id = ? ORDER BY is_available DESC, is_popular DESC, name ASC`,
    id,
  );
  return c.json({ store: publicStore(store), items });
});

catalogRoutes.get("/popular", async (c) => {
  const items = await all(
    `SELECT m.id, m.store_id, m.name, m.description, m.price, m.category, m.emoji, m.image,
            m.is_veg, m.is_popular, s.name AS store_name, s.eta_minutes, s.rating
     FROM menu_items m
     JOIN stores s ON s.id = m.store_id
     WHERE m.is_available = 1 AND m.is_popular = 1 AND s.is_open = 1
     ORDER BY s.rating DESC, m.price ASC
     LIMIT 8`,
  );
  return c.json({ items });
});

catalogRoutes.get("/coupons", async (c) => {
  const coupons = await all(
    `SELECT id, code, description, type, value, min_order, max_discount, expires_at, usage_limit, used_count
     FROM coupons
     WHERE is_active = 1 AND (expires_at IS NULL OR expires_at > ?)
       AND (usage_limit IS NULL OR used_count < usage_limit)
     ORDER BY min_order ASC`,
    Date.now(),
  );
  return c.json({ coupons });
});

catalogRoutes.post("/coupons/validate", async (c) => {
  rateLimit("coupon-validate", 60, 60_000);
  const body = parse(
    z.object({
      code: z.string().trim().min(1, "Enter a coupon code.").max(30),
      subtotal: z.number().min(0).max(100000),
      storeId: z.number().int().optional(),
    }),
    await readJson(c),
  );

  const coupon = await findCoupon(body.code, body.storeId ?? null);
  if (body.subtotal < coupon.min_order) {
    return c.json(
      {
        error: `Add ₹${Math.ceil(coupon.min_order - body.subtotal)} more to use ${coupon.code}.`,
        minOrder: coupon.min_order,
      },
      400,
    );
  }

  const discount = couponDiscount(coupon, body.subtotal);
  return c.json({
    coupon: { code: coupon.code, description: coupon.description, type: coupon.type, value: coupon.value },
    discount: round2(discount),
  });
});
