import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

const dbPath = process.env.DB_PATH || "data/foodiescart.db";
mkdirSync(dirname(dbPath), { recursive: true });

export const db = new Database(dbPath, { create: true });
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE,
  password_hash TEXT    NOT NULL,
  phone         TEXT,
  address       TEXT,
  created_at    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT    PRIMARY KEY,
  kind       TEXT    NOT NULL,
  subject_id INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS stores (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT    NOT NULL,
  email         TEXT    NOT NULL UNIQUE,
  owner_name    TEXT    NOT NULL,
  password_hash TEXT    NOT NULL,
  phone         TEXT    NOT NULL DEFAULT '',
  cuisine       TEXT    NOT NULL DEFAULT 'Multi-cuisine',
  description   TEXT    NOT NULL DEFAULT '',
  address       TEXT    NOT NULL DEFAULT '',
  emoji         TEXT    NOT NULL DEFAULT '🍽️',
  cover         TEXT,
  accent        TEXT    NOT NULL DEFAULT 'spice',
  rating        REAL    NOT NULL DEFAULT 4.5,
  eta_minutes   INTEGER NOT NULL DEFAULT 30,
  delivery_fee  REAL    NOT NULL DEFAULT 29,
  min_order     REAL    NOT NULL DEFAULT 149,
  is_open       INTEGER NOT NULL DEFAULT 1,
  discount_text TEXT,
  created_at    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS menu_items (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  store_id     INTEGER NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name         TEXT    NOT NULL,
  description  TEXT    NOT NULL DEFAULT '',
  price        REAL    NOT NULL,
  category     TEXT    NOT NULL DEFAULT 'Mains',
  emoji        TEXT    NOT NULL DEFAULT '🍽️',
  is_veg       INTEGER NOT NULL DEFAULT 0,
  is_popular   INTEGER NOT NULL DEFAULT 0,
  is_available INTEGER NOT NULL DEFAULT 1,
  image        TEXT,
  image_credit TEXT,
  created_at   INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS coupons (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  store_id      INTEGER REFERENCES stores(id) ON DELETE CASCADE,
  code          TEXT    NOT NULL UNIQUE,
  description   TEXT    NOT NULL DEFAULT '',
  type          TEXT    NOT NULL,
  value         REAL    NOT NULL,
  min_order     REAL    NOT NULL DEFAULT 0,
  max_discount  REAL,
  expires_at    INTEGER,
  usage_limit   INTEGER,
  used_count    INTEGER NOT NULL DEFAULT 0,
  is_active     INTEGER NOT NULL DEFAULT 1,
  created_at    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  code           TEXT    NOT NULL UNIQUE,
  user_id        INTEGER NOT NULL REFERENCES users(id),
  store_id       INTEGER NOT NULL REFERENCES stores(id),
  status         TEXT    NOT NULL DEFAULT 'placed',
  subtotal       REAL    NOT NULL,
  discount       REAL    NOT NULL DEFAULT 0,
  delivery_fee   REAL    NOT NULL DEFAULT 0,
  tax            REAL    NOT NULL DEFAULT 0,
  total          REAL    NOT NULL,
  coupon_code    TEXT,
  address        TEXT    NOT NULL,
  phone          TEXT    NOT NULL,
  notes          TEXT,
  payment_method TEXT    NOT NULL DEFAULT 'cod',
  rider          TEXT,
  eta_minutes    INTEGER NOT NULL DEFAULT 30,
  created_at     INTEGER NOT NULL,
  updated_at     INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS order_items (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  item_id  INTEGER,
    name    TEXT    NOT NULL,
  emoji   TEXT    NOT NULL DEFAULT '🍽️',
  image   TEXT,
  price   REAL    NOT NULL,
  qty     INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS order_events (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id   INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status     TEXT    NOT NULL,
  note       TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_orders_user  ON orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_store ON orders(store_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_menu_store   ON menu_items(store_id);
CREATE INDEX IF NOT EXISTS idx_events_order ON order_events(order_id);
`);

function ensureColumn(table: string, column: string, definition: string) {
  const columns = db.query(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!columns.some((entry) => entry.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

ensureColumn("menu_items", "image", "TEXT");
ensureColumn("menu_items", "image_credit", "TEXT");
ensureColumn("stores", "cover", "TEXT");
ensureColumn("order_items", "image", "TEXT");

export function one<T = any>(sql: string, ...params: any[]): T | null {
  return db.query(sql).get(...params) as T | null;
}

export function all<T = any>(sql: string, ...params: any[]): T[] {
  return db.query(sql).all(...params) as T[];
}

export function run(sql: string, ...params: any[]) {
  return db.query(sql).run(...params);
}

/** Shapes a store row for public consumption (never leaks the password hash). */
export function publicStore(s: any) {
  if (!s) return null;
  const { password_hash, email, ...rest } = s;
  return rest;
}
