import { spawn, spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import path from "node:path";
import { createDatabase } from "./database";

/** Start the production build against a throwaway database. Run `npm run build` first. */
const port = process.argv[2];
const dir = path.resolve(".tmp/e2e");
rmSync(dir, { recursive: true, force: true });
const env = {
  ...process.env,
  NODE_ENV: "production" as const,
  DATABASE_URL: `file:${path.join(dir, "e2e.db")}`,
  UPLOAD_DIR: path.join(dir, "uploads"),
  SITE_URL: `http://localhost:${port}`,
  APP_SECRET: "e2e-secret-e2e-secret-e2e-secret-e2e",
  TRUST_PROXY: "false",
  SEED_DEMO: "false",
  SEED_ADMIN_NAME: "Test Owner",
  SEED_ADMIN_EMAIL: "owner@example.test",
  SEED_ADMIN_PASSWORD: "e2e-Owner-password-1",
};
createDatabase(path.join(dir, "e2e.db"));
const seed = spawnSync("npx tsx prisma/seed.ts", { env, stdio: "inherit", shell: true });
if (seed.status !== 0) process.exit(1);
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", port], { env, stdio: "inherit" });
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => server.kill(signal));
server.on("exit", (code) => process.exit(code ?? 0));
