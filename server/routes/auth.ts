import { Hono } from "hono";
import { z } from "zod";
import { clearSession, currentStore, currentUser, issueSession, requireStore, requireUser, storeById } from "../auth";
import { one, publicStore, run } from "../db";
import { rateLimit } from "../ratelimit";
import { email as emailSchema, HttpError, parse, password as passwordSchema, readJson } from "../validate";

export const authRoutes = new Hono();

const ipKey = (c: any) =>
  (c.req.header("x-forwarded-for")?.split(",")[0]?.trim() || "local") + ":" + (c.req.header("user-agent") ?? "").slice(0, 40);

// A throwaway hash so unknown emails take the same time to reject.
let decoyHash: string | null = null;
async function decoy() {
  if (!decoyHash) decoyHash = await Bun.password.hash("not-a-real-password", { algorithm: "argon2id" });
  return decoyHash;
}

const publicUser = (id: number) =>
  one("SELECT id, name, email, phone, address, created_at FROM users WHERE id = ?", id);

/* ------------------------------- customers ------------------------------- */

authRoutes.post("/auth/register", async (c) => {
  rateLimit(`register:${ipKey(c)}`, 8, 10 * 60_000);
  const body = parse(
    z.object({
      name: z.string().trim().min(2, "Enter your full name.").max(60),
      email: emailSchema,
      password: passwordSchema,
      phone: z.string().trim().max(20).optional(),
    }),
    await readJson(c),
  );

  if (one("SELECT id FROM users WHERE email = ?", body.email)) {
    throw new HttpError(409, "An account with that email already exists. Try signing in.");
  }

  const hash = await Bun.password.hash(body.password, { algorithm: "argon2id" });
  const result = run(
    "INSERT INTO users (name, email, password_hash, phone, created_at) VALUES (?, ?, ?, ?, ?)",
    body.name,
    body.email,
    hash,
    body.phone || null,
    Date.now(),
  );
  const id = Number(result.lastInsertRowid);
  issueSession(c, "user", id);
  return c.json({ user: publicUser(id) }, 201);
});

authRoutes.post("/auth/login", async (c) => {
  rateLimit(`login:${ipKey(c)}`, 10, 10 * 60_000);
  const body = parse(
    z.object({ email: emailSchema, password: z.string().min(1, "Enter your password.") }),
    await readJson(c),
  );

  const row = one<{ id: number; password_hash: string }>(
    "SELECT id, password_hash FROM users WHERE email = ?",
    body.email,
  );
  if (!row) {
    await Bun.password.verify(body.password, await decoy());
    throw new HttpError(401, "Email or password is incorrect.");
  }
  const ok = await Bun.password.verify(body.password, row.password_hash);
  if (!ok) throw new HttpError(401, "Email or password is incorrect.");

  issueSession(c, "user", row.id);
  return c.json({ user: publicUser(row.id) });
});

authRoutes.post("/auth/logout", (c) => {
  clearSession(c, "user");
  return c.json({ ok: true });
});

authRoutes.get("/auth/me", (c) => {
  const user = currentUser(c);
  return c.json({ user });
});

authRoutes.patch("/auth/me", requireUser, async (c) => {
  const body = parse(
    z.object({
      name: z.string().trim().min(2, "Enter your full name.").max(60).optional(),
      phone: z.string().trim().max(20).optional(),
      address: z.string().trim().max(240).optional(),
    }),
    await readJson(c),
  );
  const user = currentUser(c)!;
  run(
    "UPDATE users SET name = COALESCE(?, name), phone = COALESCE(?, phone), address = COALESCE(?, address) WHERE id = ?",
    body.name ?? null,
    body.phone ?? null,
    body.address ?? null,
    user.id,
  );
  return c.json({ user: publicUser(user.id) });
});

/* --------------------------------- stores -------------------------------- */

authRoutes.post("/store/auth/register", async (c) => {
  rateLimit(`store-register:${ipKey(c)}`, 6, 10 * 60_000);
  const body = parse(
    z.object({
      name: z.string().trim().min(2, "Enter your restaurant name.").max(60),
      ownerName: z.string().trim().min(2, "Enter the owner's name.").max(60),
      email: emailSchema,
      password: passwordSchema,
      phone: z.string().trim().min(6, "Enter a contact number.").max(20),
      cuisine: z.string().trim().min(2).max(40),
      address: z.string().trim().min(6, "Enter the kitchen address.").max(160),
    }),
    await readJson(c),
  );

  if (one("SELECT id FROM stores WHERE email = ?", body.email)) {
    throw new HttpError(409, "A store with that email already exists. Try signing in.");
  }

  const hash = await Bun.password.hash(body.password, { algorithm: "argon2id" });
  const result = run(
    `INSERT INTO stores (name, email, owner_name, password_hash, phone, cuisine, description, address,
                         emoji, accent, rating, eta_minutes, delivery_fee, min_order, is_open, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, '🍽️', 'spice', 4.5, 30, 29, 149, 0, ?)`,
    body.name,
    body.email,
    body.ownerName,
    hash,
    body.phone,
    body.cuisine,
    `${body.name} just joined FoodiesCart.`,
    body.address,
    Date.now(),
  );
  const id = Number(result.lastInsertRowid);
  issueSession(c, "store", id);
  return c.json({ store: publicStore(storeById(id)) }, 201);
});

authRoutes.post("/store/auth/login", async (c) => {
  rateLimit(`store-login:${ipKey(c)}`, 10, 10 * 60_000);
  const body = parse(
    z.object({ email: emailSchema, password: z.string().min(1, "Enter your password.") }),
    await readJson(c),
  );

  const row = one<{ id: number; password_hash: string }>(
    "SELECT id, password_hash FROM stores WHERE email = ?",
    body.email,
  );
  if (!row) {
    await Bun.password.verify(body.password, await decoy());
    throw new HttpError(401, "Store email or password is incorrect.");
  }
  const ok = await Bun.password.verify(body.password, row.password_hash);
  if (!ok) throw new HttpError(401, "Store email or password is incorrect.");

  issueSession(c, "store", row.id);
  return c.json({ store: publicStore(storeById(row.id)) });
});

authRoutes.post("/store/auth/logout", (c) => {
  clearSession(c, "store");
  return c.json({ ok: true });
});

authRoutes.get("/store/auth/me", (c) => {
  const store = currentStore(c);
  return c.json({ store: store ? publicStore(store) : null });
});

authRoutes.patch("/store/profile", requireStore, async (c) => {
  const body = parse(
    z.object({
      name: z.string().trim().min(2).max(60).optional(),
      description: z.string().trim().max(300).optional(),
      phone: z.string().trim().max(20).optional(),
      address: z.string().trim().max(160).optional(),
      emoji: z.string().trim().max(8).optional(),
      is_open: z.boolean().optional(),
      eta_minutes: z.number().int().min(10).max(120).optional(),
      delivery_fee: z.number().min(0).max(300).optional(),
      min_order: z.number().min(0).max(2000).optional(),
    }),
    await readJson(c),
  );
  const store = currentStore(c)!;
  run(
    `UPDATE stores SET
       name = COALESCE(?, name),
       description = COALESCE(?, description),
       phone = COALESCE(?, phone),
       address = COALESCE(?, address),
       emoji = COALESCE(?, emoji),
       is_open = COALESCE(?, is_open),
       eta_minutes = COALESCE(?, eta_minutes),
       delivery_fee = COALESCE(?, delivery_fee),
       min_order = COALESCE(?, min_order)
     WHERE id = ?`,
    body.name ?? null,
    body.description ?? null,
    body.phone ?? null,
    body.address ?? null,
    body.emoji ?? null,
    body.is_open == null ? null : body.is_open ? 1 : 0,
    body.eta_minutes ?? null,
    body.delivery_fee ?? null,
    body.min_order ?? null,
    store.id,
  );
  return c.json({ store: publicStore(currentStore(c)) });
});
