import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { createApiApp, ensureReady } from "./app.ts";

const PORT = Number(process.env.PORT ?? process.env.FOODIESCART_PORT ?? 3001);
const DIST = join(process.cwd(), "dist");
const PROD = process.env.NODE_ENV === "production";

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};

await ensureReady();

const app = createApiApp();

/* ------------------------------ static frontend --------------------------- */

app.get("*", async (c) => {
  const pathname = decodeURIComponent(new URL(c.req.url).pathname);
  if (pathname.includes("..")) return c.text("Not found", 404);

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
      const contentType = MIME[extname(candidate).toLowerCase()] ?? "application/octet-stream";
      return new Response(readFileSync(candidate), {
        headers: { "Content-Type": contentType, "Cache-Control": cacheControl },
      });
    }
  }

  const indexPath = join(DIST, "index.html");
  if (!existsSync(indexPath) || !isFile(indexPath)) {
    return c.html(
      `<body style="font-family:system-ui;background:#14100d;color:#fff8f1;padding:48px">
         <h1>FoodiesCart API is running</h1>
         <p>The frontend hasn't been built yet. Run <code>npm run build</code> or use <code>bun run dev</code>.</p>
       </body>`,
      200,
    );
  }

  return new Response(readFileSync(indexPath), {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" },
  });
});

if (!process.env.TURSO_DATABASE_URL) {
  mkdirSync(join(process.cwd(), "data"), { recursive: true });
}

const bunGlobal = (globalThis as { Bun?: { serve: Function } }).Bun;
if (bunGlobal?.serve) {
  const server = bunGlobal.serve({
    port: PORT,
    hostname: "127.0.0.1",
    fetch: app.fetch,
    maxRequestBodySize: 1024 * 1024,
  });
  console.log(`FoodiesCart API + app → http://127.0.0.1:${server.port}${PROD ? " (production)" : ""}`);
} else {
  const server = createServer(async (req, res) => {
    try {
      const url = `http://${req.headers.host || `127.0.0.1:${PORT}`}${req.url || "/"}`;
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) {
        if (Array.isArray(v)) {
          for (const item of v) headers.append(k, item);
        } else if (v !== undefined) {
          headers.set(k, v);
        }
      }
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(Buffer.from(chunk));
      const method = req.method || "GET";
      const body = method === "GET" || method === "HEAD" ? undefined : Buffer.concat(chunks);

      const response = await app.fetch(new Request(url, { method, headers, body }));
      res.statusCode = response.status;
      response.headers.forEach((value, key) => {
        if (key.toLowerCase() === "set-cookie") {
          const existing = res.getHeader("set-cookie");
          const list = Array.isArray(existing) ? existing : existing ? [String(existing)] : [];
          res.setHeader("set-cookie", [...list, value]);
        } else {
          res.setHeader(key, value);
        }
      });
      const buf = Buffer.from(await response.arrayBuffer());
      res.end(buf);
    } catch (err) {
      console.error("[node-server]", err);
      res.statusCode = 500;
      res.end("Internal Server Error");
    }
  });
  server.listen(PORT, "127.0.0.1", () => {
    console.log(`FoodiesCart API + app → http://127.0.0.1:${PORT}${PROD ? " (production)" : ""}`);
  });
}
