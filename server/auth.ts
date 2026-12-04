import type { Context, Next } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { all, one, run } from "./db";
import { HttpError } from "./validate";

export type SessionKind = "user" | "store";

const COOKIE: Record<SessionKind, string> = {
  user: "fc_session",
  store: "fc_store_session",
};
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function tokenHash(token: string) {
  return new Bun.CryptoHasher("sha256").update(token).digest("hex");
}

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function issueSession(c: Context, kind: SessionKind, subjectId: number) {
  const token = randomToken();
  const expires = Date.now() + SESSION_TTL_MS;
  run(
    "INSERT INTO sessions (token_hash, kind, subject_id, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
    tokenHash(token),
    kind,
    subjectId,
    expires,
    Date.now(),
  );
  // Housekeeping: drop expired sessions on each sign-in.
  run("DELETE FROM sessions WHERE expires_at < ?", Date.now());

  setCookie(c, COOKIE[kind], token, {
    httpOnly: true,
    sameSite: "Lax",
    secure: new URL(c.req.url).protocol === "https:",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export function clearSession(c: Context, kind: SessionKind) {
  const token = getCookie(c, COOKIE[kind]);
  if (token) run("DELETE FROM sessions WHERE token_hash = ?", tokenHash(token));
  deleteCookie(c, COOKIE[kind], { path: "/" });
}

function sessionSubject(c: Context, kind: SessionKind): number | null {
  const token = getCookie(c, COOKIE[kind]);
  if (!token) return null;
  const row = one<{ subject_id: number; expires_at: number }>(
    "SELECT subject_id, expires_at FROM sessions WHERE token_hash = ? AND kind = ?",
    tokenHash(token),
    kind,
  );
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    run("DELETE FROM sessions WHERE token_hash = ?", tokenHash(token));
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

export function currentUser(c: Context): UserRow | null {
  const id = sessionSubject(c, "user");
  if (!id) return null;
  return one<UserRow>(
    "SELECT id, name, email, phone, address, created_at FROM users WHERE id = ?",
    id,
  );
}

export function storeById(id: number): StoreRow | null {
  return one<StoreRow>(
    `SELECT id, name, email, owner_name, phone, cuisine, description, address, emoji,
            accent, rating, eta_minutes, delivery_fee, min_order, is_open, discount_text, created_at
     FROM stores WHERE id = ?`,
    id,
  );
}

export function currentStore(c: Context): StoreRow | null {
  const id = sessionSubject(c, "store");
  return id ? storeById(id) : null;
}

export async function requireUser(c: Context, next: Next) {
  const user = currentUser(c);
  if (!user) throw new HttpError(401, "Please sign in to continue.");
  c.set("user", user);
  await next();
}

export async function requireStore(c: Context, next: Next) {
  const store = currentStore(c);
  if (!store) throw new HttpError(401, "Sign in with a store account to continue.");
  c.set("store", store);
  await next();
}

export function requireOwner(c: Context, ownerId: number) {
  const user = currentUser(c);
  if (!user || user.id !== ownerId) throw new HttpError(403, "That order isn't yours.");
  return user;
}
