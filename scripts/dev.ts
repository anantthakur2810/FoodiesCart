import { spawn } from "node:child_process";

const isWin = process.platform === "win32";
const runtime = process.execPath;

// Starts the Hono API server and the Vite dev server together.
const server = spawn(runtime, ["server/index.ts"], {
  stdio: "inherit",
  env: process.env,
});

const vite = spawn(isWin ? "npx.cmd" : "npx", ["vite"], {
  stdio: "inherit",
  env: process.env,
  shell: isWin,
});

const shutdown = (code = 0) => {
  server.kill();
  vite.kill();
  process.exit(code);
};

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

server.on("exit", (code) => shutdown(code ?? 0));
vite.on("exit", (code) => shutdown(code ?? 0));
