import { createClient, type Client, type InValue } from "@libsql/client/web";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

export type DbParam = string | number | boolean | bigint | Uint8Array | null | undefined;

export type RunResult = {
  lastInsertRowid: number;
  changes: number;
};

export interface DbExecutor {
  one<T = any>(sql: string, ...params: DbParam[]): Promise<T | null>;
  all<T = any>(sql: string, ...params: DbParam[]): Promise<T[]>;
  run(sql: string, ...params: DbParam[]): Promise<RunResult>;
}

function normalizeParams(params: DbParam[]): InValue[] {
  return params.map((value) => {
    if (value === undefined) return null;
    if (typeof value === "number" && Number.isNaN(value)) return null;
    return value;
  });
}

function rowToObject<T>(columns: string[], row: Record<string, unknown> & ArrayLike<unknown>): T {
  const out: Record<string, unknown> = {};
  for (let i = 0; i < columns.length; i += 1) {
    const key = columns[i]!;
    const val = row[key] !== undefined ? row[key] : row[i];
    out[key] = typeof val === "bigint" ? Number(val) : val;
  }
  return out as T;
}

function plainRow<T>(row: Record<string, unknown> | undefined): T | null {
  if (!row) return null;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    out[k] = typeof v === "bigint" ? Number(v) : v;
  }
  return out as T;
}

type Driver = DbExecutor & {
  execStatements(statements: string[]): Promise<void>;
  transaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T>;
};

let driverPromise: Promise<Driver> | null = null;
let initPromise: Promise<void> | null = null;

async function createTursoDriver(url: string, authToken?: string): Promise<Driver> {
  const client: Client = createClient({
    url,
    authToken: authToken || undefined,
  });

  const wrap = (runner: Pick<Client, "execute">): DbExecutor => ({
    async one<T = any>(sql: string, ...params: DbParam[]): Promise<T | null> {
      const res = await runner.execute({ sql, args: normalizeParams(params) });
      const row = res.rows[0];
      if (!row) return null;
      return rowToObject<T>(res.columns, row as any);
    },
    async all<T = any>(sql: string, ...params: DbParam[]): Promise<T[]> {
      const res = await runner.execute({ sql, args: normalizeParams(params) });
      return res.rows.map((row) => rowToObject<T>(res.columns, row as any));
    },
    async run(sql: string, ...params: DbParam[]): Promise<RunResult> {
      const res = await runner.execute({ sql, args: normalizeParams(params) });
      return {
        lastInsertRowid: Number(res.lastInsertRowid ?? 0),
        changes: res.rowsAffected ?? 0,
      };
    },
  });

  const base = wrap(client);
  return {
    ...base,
    async execStatements(statements: string[]) {
      for (const sql of statements) {
        await client.execute(sql);
      }
    },
    async transaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
      const tx = await client.transaction("write");
      try {
        const result = await fn(wrap(tx));
        await tx.commit();
        return result;
      } catch (err) {
        try {
          await tx.rollback();
        } catch {
          // Ignore rollback error if transaction already closed.
        }
        throw err;
      }
    },
  };
}

async function createLocalSqliteDriver(): Promise<Driver> {
  const defaultPath = process.env.VERCEL ? "/tmp/foodiescart.db" : "data/foodiescart.db";
  const dbPath = process.env.DB_PATH || defaultPath;
  mkdirSync(dirname(dbPath), { recursive: true });

  const bunGlobal = (globalThis as { Bun?: unknown }).Bun;
  if (bunGlobal) {
    const bunSqliteMod = "bun:sqlite";
    const { Database } = await import(/* @vite-ignore */ bunSqliteMod);
    const db = new Database(dbPath, { create: true });
    db.exec("PRAGMA journal_mode = WAL");
    db.exec("PRAGMA foreign_keys = ON");

    const exec: DbExecutor = {
      async one<T = any>(sql: string, ...params: DbParam[]): Promise<T | null> {
        return plainRow<T>(db.query(sql).get(...normalizeParams(params)));
      },
      async all<T = any>(sql: string, ...params: DbParam[]): Promise<T[]> {
        return (db.query(sql).all(...normalizeParams(params)) as any[]).map((r) => plainRow<T>(r)!);
      },
      async run(sql: string, ...params: DbParam[]): Promise<RunResult> {
        const res = db.query(sql).run(...normalizeParams(params));
        return {
          lastInsertRowid: Number(res.lastInsertRowid ?? 0),
          changes: Number(res.changes ?? 0),
        };
      },
    };

    return {
      ...exec,
      async execStatements(statements: string[]) {
        for (const sql of statements) db.exec(sql);
      },
      async transaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
        db.exec("BEGIN IMMEDIATE");
        try {
          const result = await fn(exec);
          db.exec("COMMIT");
          return result;
        } catch (err) {
          try {
            db.exec("ROLLBACK");
          } catch {
            // Ignore rollback errors.
          }
          throw err;
        }
      },
    };
  }

  const nodeSqliteMod = "node:sqlite";
  const { DatabaseSync } = await import(/* @vite-ignore */ nodeSqliteMod);
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL");
  db.exec("PRAGMA foreign_keys = ON");

  const exec: DbExecutor = {
    async one<T = any>(sql: string, ...params: DbParam[]): Promise<T | null> {
      const row = db.prepare(sql).get(...normalizeParams(params));
      return plainRow<T>(row as any);
    },
    async all<T = any>(sql: string, ...params: DbParam[]): Promise<T[]> {
      const rows = db.prepare(sql).all(...normalizeParams(params)) as any[];
      return rows.map((r) => plainRow<T>(r)!);
    },
    async run(sql: string, ...params: DbParam[]): Promise<RunResult> {
      const res = db.prepare(sql).run(...normalizeParams(params));
      return {
        lastInsertRowid: Number(res.lastInsertRowid ?? 0),
        changes: Number(res.changes ?? 0),
      };
    },
  };

  return {
    ...exec,
    async execStatements(statements: string[]) {
      for (const sql of statements) db.exec(sql);
    },
    async transaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
      db.exec("BEGIN IMMEDIATE");
      try {
        const result = await fn(exec);
        db.exec("COMMIT");
        return result;
      } catch (err) {
        try {
          db.exec("ROLLBACK");
        } catch {
          // Ignore rollback errors.
        }
        throw err;
      }
    },
  };
}

function getDriver(): Promise<Driver> {
  if (!driverPromise) {
    const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
    if (tursoUrl) {
      driverPromise = createTursoDriver(tursoUrl, process.env.TURSO_AUTH_TOKEN?.trim());
    } else {
      driverPromise = createLocalSqliteDriver();
    }
  }
  return driverPromise;
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL,
    email         TEXT    NOT NULL UNIQUE,
    password_hash TEXT    NOT NULL,
    phone         TEXT,
    address       TEXT,
    created_at    INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT    PRIMARY KEY,
    kind       TEXT    NOT NULL,
    subject_id INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS stores (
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
  )`,
  `CREATE TABLE IF NOT EXISTS menu_items (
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
  )`,
  `CREATE TABLE IF NOT EXISTS coupons (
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
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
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
  )`,
  `CREATE TABLE IF NOT EXISTS order_items (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    item_id  INTEGER,
    name     TEXT    NOT NULL,
    emoji    TEXT    NOT NULL DEFAULT '🍽️',
    image    TEXT,
    price    REAL    NOT NULL,
    qty      INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS order_events (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id   INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    status     TEXT    NOT NULL,
    note       TEXT,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_orders_user  ON orders(user_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_store ON orders(store_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_menu_store   ON menu_items(store_id)`,
  `CREATE INDEX IF NOT EXISTS idx_events_order ON order_events(order_id)`,
];

async function ensureColumn(driver: Driver, table: string, column: string, definition: string) {
  const columns = await driver.all<{ name: string }>(`PRAGMA table_info(${table})`);
  if (!columns.some((entry) => entry.name === column)) {
    await driver.run(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

export function initDb(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      const driver = await getDriver();
      await driver.execStatements(SCHEMA_STATEMENTS);
      await ensureColumn(driver, "menu_items", "image", "TEXT");
      await ensureColumn(driver, "menu_items", "image_credit", "TEXT");
      await ensureColumn(driver, "stores", "cover", "TEXT");
      await ensureColumn(driver, "order_items", "image", "TEXT");
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export async function one<T = any>(sql: string, ...params: DbParam[]): Promise<T | null> {
  const driver = await getDriver();
  return driver.one<T>(sql, ...params);
}

export async function all<T = any>(sql: string, ...params: DbParam[]): Promise<T[]> {
  const driver = await getDriver();
  return driver.all<T>(sql, ...params);
}

export async function run(sql: string, ...params: DbParam[]): Promise<RunResult> {
  const driver = await getDriver();
  return driver.run(sql, ...params);
}

export async function transaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
  const driver = await getDriver();
  return driver.transaction(fn);
}

/** Shapes a store row for public consumption (never leaks the password hash). */
export function publicStore(s: any) {
  if (!s) return null;
  const { password_hash, email, ...rest } = s;
  return rest;
}
