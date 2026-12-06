import { Hono } from "hono";
import { initDb } from "./db.ts";
import { RateLimitError } from "./ratelimit.ts";
import { authRoutes } from "./routes/auth.ts";
import { catalogRoutes } from "./routes/catalog.ts";
import { orderRoutes } from "./routes/orders.ts";
import { storeRoutes } from "./routes/store.ts";
import { seedIfEmpty } from "./seed.ts";
import { HttpError } from "./validate.ts";

let readyPromise: Promise<void> | null = null;

export function ensureReady(): Promise<void> {
  if (!readyPromise) {
    readyPromise = (async () => {
      await initDb();
      await seedIfEmpty();
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

export function createApiApp() {
  const app = new Hono();

  /* ------------------------------ security layer ---------------------------- */

  app.use("*", async (c, next) => {
    await next();

    c.header("X-Content-Type-Options", "nosniff");
    c.header("X-Frame-Options", "DENY");
    c.header("Referrer-Policy", "strict-origin-when-cross-origin");
    c.header("Permissions-Policy", "camera=(), microphone=(), geolocation=(self), payment=()");
    c.header("Cross-Origin-Opener-Policy", "same-origin");
    c.header(
      "Content-Security-Policy",
      [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: blob:",
        "connect-src 'self'",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "object-src 'none'",
      ].join("; "),
    );
    const proto =
      c.req.header("x-forwarded-proto")?.split(",")[0]?.trim() ||
      new URL(c.req.url).protocol.replace(":", "");
    if (proto === "https") {
      c.header("Strict-Transport-Security", "max-age=15552000; includeSubDomains");
    }
  });

  /** Blocks cross-site state-changing requests (CSRF) even though cookies are SameSite. */
  app.use("/api/*", async (c, next) => {
    const method = c.req.method.toUpperCase();
    if (method === "GET" || method === "HEAD" || method === "OPTIONS") return next();

    const origin = c.req.header("origin");
    if (!origin) {
      throw new Error("Blocked: missing Origin header on a state-changing request.");
    }
    const expectedHost = (c.req.header("x-forwarded-host") || c.req.header("host") || "")
      .split(",")[0]
      ?.trim();
    let originHost = "";
    try {
      originHost = new URL(origin).host;
    } catch {
      throw new Error("Blocked: invalid Origin header.");
    }
    if (originHost !== expectedHost) {
      // Vite's dev proxy rewrites the host, so loopback origins are trusted in development.
      const loopback = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(originHost);
      if (!loopback) throw new Error("Blocked: cross-origin request rejected.");
    }
    await next();
  });

  app.use("/api/*", async (_c, next) => {
    await ensureReady();
    await next();
  });

  app.onError((err, c) => {
    if (err instanceof HttpError) return c.json({ error: err.message }, err.status as any);
    if (err instanceof RateLimitError) return c.json({ error: err.message }, 429);
    const message = err instanceof Error ? err.message : "Something went wrong.";
    if (message.startsWith("Blocked:")) return c.json({ error: "Request blocked." }, 403);
    console.error("[api]", err);
    return c.json({ error: "Something went wrong on our side. Please try again." }, 500);
  });

  app.notFound((c) => c.json({ error: "Not found." }, 404));

  /* ---------------------------------- routes -------------------------------- */

  app.get("/api/health", (c) => c.json({ ok: true, time: Date.now() }));
  app.route("/api", authRoutes);
  app.route("/api", catalogRoutes);
  app.route("/api", orderRoutes);
  app.route("/api", storeRoutes);

  return app;
}
