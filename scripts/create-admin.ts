import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { hashPassword } from "../src/lib/auth/password";
import { prisma } from "../src/lib/prisma";
import { createUserSchema } from "../src/lib/validations/admin";

/**
 * Create a SUPER_ADMIN from the terminal, or reset the password of an existing account.
 * The password is never echoed or stored in shell history.
 */
let hidden = false;
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!hidden) process.stdout.write(chunk);
    done();
  },
});
const rl = createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });

async function askSecret(question: string) {
  process.stdout.write(question);
  hidden = true;
  const answer = await rl.question("");
  hidden = false;
  process.stdout.write("\n");
  return answer;
}

async function main() {
  const email = (await rl.question("Email: ")).trim().toLowerCase();
  const existing = email ? await prisma.admin.findUnique({ where: { email } }) : null;
  if (existing) {
    const answer = await rl.question(`${email} already exists. Reset its password and make it an active super admin? (yes/no) `);
    if (answer.trim().toLowerCase() !== "yes") return console.log("Nothing changed.");
  }
  const name = existing?.name ?? (await rl.question("Name: "));
  const password = await askSecret("Password (12 or more characters, hidden): ");
  if ((await askSecret("Repeat password: ")) !== password) throw new Error("The passwords do not match.");

  const parsed = createUserSchema.safeParse({ name, email, password, role: "SUPER_ADMIN" });
  if (!parsed.success) throw new Error(parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("\n"));

  const passwordHash = await hashPassword(parsed.data.password);
  const admin = await prisma.admin.upsert({
    where: { email },
    create: { name: parsed.data.name, email, role: "SUPER_ADMIN", passwordHash },
    update: { passwordHash, role: "SUPER_ADMIN", isActive: true },
  });
  await prisma.session.deleteMany({ where: { adminId: admin.id } });
  console.log(existing ? "Password reset." : "Super admin created. Sign in at /admin/login.");
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    rl.close();
    await prisma.$disconnect();
  });
