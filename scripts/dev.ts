export {};

// Starts the Hono/Bun API and the Vite dev server together.
const server = Bun.spawn(["bun", "--hot", "server/index.ts"], {
  stdio: ["inherit", "inherit", "inherit"],
  env: process.env,
});

const vite = Bun.spawn(["bun", "x", "vite"], {
  stdio: ["inherit", "inherit", "inherit"],
  env: process.env,
});

const shutdown = () => {
  server.kill();
  vite.kill();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

const code = await Promise.race([server.exited, vite.exited]);
shutdown();
process.exit(code);
