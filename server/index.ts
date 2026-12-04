import { Hono } from "hono";
import { mkdirSync, statSync } from "node:fs";
import { join } from "node:path";
import "./db";
import { authRoutes } from "./routes/auth";
import { catalogRoutes } from "./routes/catalog";
import { orderRoutes } from "./routes/orders";
import { storeRoutes } from "./routes/store";
import { seedIfEmpty } from "./seed";
import { HttpError } from "./validate";
import { RateLimitError } from "./ratelimit";

const PORT = Number(process.env.FOODIESCART_PORT ?? 3001);
const DIST = join(process.cwd(), "dist");
const PROD = process.env.NODE_ENV === "production";

await seedIfEmpty();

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
  if (new URL(c.req.url).protocol === "https:") {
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
  const expectedHost = c.req.header("host");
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

/* ------------------------------ static frontend --------------------------- */

app.get("*", async (c) => {
  const pathname = decodeURIComponent(new URL(c.req.url).pathname);
  if (pathname.includes("..")) return c.text("Not found", 404);

  const file = (relative: string) => Bun.file(join(DIST, relative));
  const isFile = (path: string) => {
    try {
      return statSync(path).isFile();
    } catch {
      return false;
    }
  };

  if (pathname !== "/") {
    const candidate = join(DIST, pathname);
    if (isFile(candidate)) {
      const cacheControl = pathname.startsWith("/assets/")
        ? "public, max-age=31536000, immutable"
        : pathname.startsWith("/images/")
          ? "public, max-age=300"
          : "public, max-age=3600";
      return new Response(file(pathname), { headers: { "Cache-Control": cacheControl } });
    }
  }

  if (!isFile(join(DIST, "index.html"))) {
    return c.html(
      `<body style="font-family:system-ui;background:#14100d;color:#fff8f1;padding:48px">
         <h1>FoodiesCart API is running</h1>
         <p>The frontend hasn't been built yet. Run <code>bun run build</code> or use <code>bun run dev</code>.</p>
       </body>`,
      200,
    );
  }

  return new Response(file("index.html"), {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" },
  });
});

mkdirSync(join(process.cwd(), "data"), { recursive: true });

const server = Bun.serve({
  port: PORT,
  hostname: "127.0.0.1",
  fetch: app.fetch,
  maxRequestBodySize: 1024 * 1024,
});

console.log(`FoodiesCart API + app → http://127.0.0.1:${server.port}${PROD ? " (production)" : ""}`);
