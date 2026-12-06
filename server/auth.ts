import type { Context, Next } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { sha256Hex } from "./crypto.ts";
import { one, run } from "./db.ts";
import { HttpError } from "./validate.ts";

export type SessionKind = "user" | "store";

const COOKIE: Record<SessionKind, string> = {
  user: "fc_session",
  store: "fc_store_session",
};
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function isSecureRequest(c: Context) {
  return (
    new URL(c.req.url).protocol === "https:" ||
    c.req.header("x-forwarded-proto")?.split(",")[0]?.trim() === "https"
  );
}

export async function issueSession(c: Context, kind: SessionKind, subjectId: number) {
  const token = randomToken();
  const expires = Date.now() + SESSION_TTL_MS;
  await run(
    "INSERT INTO sessions (token_hash, kind, subject_id, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
    sha256Hex(token),
    kind,
    subjectId,
    expires,
    Date.now(),
  );
  // Housekeeping: drop expired sessions on each sign-in.
  await run("DELETE FROM sessions WHERE expires_at < ?", Date.now());

  setCookie(c, COOKIE[kind], token, {
    httpOnly: true,
    sameSite: "Lax",
    secure: isSecureRequest(c),
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function clearSession(c: Context, kind: SessionKind) {
  const token = getCookie(c, COOKIE[kind]);
  if (token) await run("DELETE FROM sessions WHERE token_hash = ?", sha256Hex(token));
  deleteCookie(c, COOKIE[kind], { path: "/" });
}

async function sessionSubject(c: Context, kind: SessionKind): Promise<number | null> {
  const token = getCookie(c, COOKIE[kind]);
  if (!token) return null;
  const row = await one<{ subject_id: number; expires_at: number }>(
    "SELECT subject_id, expires_at FROM sessions WHERE token_hash = ? AND kind = ?",
    sha256Hex(token),
    kind,
  );
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    await run("DELETE FROM sessions WHERE token_hash = ?", sha256Hex(token));
    return null;
  }
  return row.subject_id;
}

export type UserRow = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  created_at: number;
};

export type StoreRow = {
  id: number;
  name: string;
  email: string;
  owner_name: string;
  phone: string;
  cuisine: string;
  description: string;
  address: string;
  emoji: string;
  accent: string;
  rating: number;
  eta_minutes: number;
  delivery_fee: number;
  min_order: number;
  is_open: number;
  discount_text: string | null;
  created_at: number;
};

export async function currentUser(c: Context): Promise<UserRow | null> {
  const cached = c.get("user") as UserRow | undefined;
  if (cached) return cached;
  const id = await sessionSubject(c, "user");
  if (!id) return null;
  const user = await one<UserRow>(
    "SELECT id, name, email, phone, address, created_at FROM users WHERE id = ?",
    id,
  );
  if (user) c.set("user", user);
  return user;
}

export async function storeById(id: number): Promise<StoreRow | null> {
  return one<StoreRow>(
    `SELECT id, name, email, owner_name, phone, cuisine, description, address, emoji,
            accent, rating, eta_minutes, delivery_fee, min_order, is_open, discount_text, created_at
     FROM stores WHERE id = ?`,
    id,
  );
}

export async function currentStore(c: Context): Promise<StoreRow | null> {
  const cached = c.get("store") as StoreRow | undefined;
  if (cached) return cached;
  const id = await sessionSubject(c, "store");
  if (!id) return null;
  const store = await storeById(id);
  if (store) c.set("store", store);
  return store;
}

export async function requireUser(c: Context, next: Next) {
  const user = await currentUser(c);
  if (!user) throw new HttpError(401, "Please sign in to continue.");
  c.set("user", user);
  await next();
}

export async function requireStore(c: Context, next: Next) {
  const store = await currentStore(c);
  if (!store) throw new HttpError(401, "Sign in with a store account to continue.");
  c.set("store", store);
  await next();
}

export async function requireOwner(c: Context, ownerId: number) {
  const user = await currentUser(c);
  if (!user || user.id !== ownerId) throw new HttpError(403, "That order isn't yours.");
  return user;
}
