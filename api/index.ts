import { createApiApp } from "../server/app.ts";

const app = createApiApp();

async function dispatch(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const rewrittenPath = url.searchParams.get("__path");
  if (rewrittenPath !== null) {
    url.searchParams.delete("__path");
    url.pathname = `/api/${rewrittenPath.replace(/^\/+/, "")}`;
    const method = req.method.toUpperCase();
    const init: RequestInit & { duplex?: "half" } = {
      method,
      headers: req.headers,
    };
    if (method !== "GET" && method !== "HEAD" && req.body) {
      init.body = req.body;
      init.duplex = "half";
    }
    return app.fetch(new Request(url.toString(), init));
  }
  return app.fetch(req);
}

export const GET = dispatch;
export const POST = dispatch;
export const PUT = dispatch;
export const PATCH = dispatch;
export const DELETE = dispatch;
export const OPTIONS = dispatch;
export const HEAD = dispatch;
