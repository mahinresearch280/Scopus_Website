// One-command local setup: .env with a fresh secret, folders, database, starting content.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const run = (command) => {
  console.log(`\n> ${command}`);
  const { status } = spawnSync(command, { stdio: "inherit", shell: true });
  if (status !== 0) {
    console.error(`\nSetup stopped: "${command}" failed. Fix the problem above and run it again.`);
    process.exit(status ?? 1);
  }
};

if (!existsSync(".env")) {
  const secret = randomBytes(32).toString("base64url");
  writeFileSync(".env", readFileSync(".env.example", "utf8").replace('APP_SECRET=""', `APP_SECRET="${secret}"`));
  console.log("Created .env with a random APP_SECRET.");
} else {
  console.log(".env already exists, left unchanged.");
}
mkdirSync("data", { recursive: true });
mkdirSync("storage/uploads", { recursive: true });

run("npx prisma generate");
run("npx prisma migrate deploy");
run("npx tsx prisma/seed.ts");

console.log("\nReady. If no super admin was created above, run `npm run admin:create`, then `npm run dev`.");
