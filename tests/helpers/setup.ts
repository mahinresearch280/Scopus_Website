import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, vi } from "vitest";
import { createDatabase } from "./database";

const dir = mkdtempSync(path.join(tmpdir(), "scopus-test-"));
process.env.DATABASE_URL = `file:${path.join(dir, "test.db")}`;
process.env.UPLOAD_DIR = path.join(dir, "uploads");
process.env.APP_SECRET = "test-secret-test-secret-test-secret-00";
process.env.SITE_URL = "http://localhost:3000";
process.env.TRUST_PROXY = "true";
createDatabase(path.join(dir, "test.db"));

/** A stand-in for the browser's cookies and request headers. */
export const request = { cookies: new Map<string, string>(), headers: new Headers({ "x-forwarded-for": "203.0.113.1" }) };
vi.stubGlobal("__request", request);

vi.mock("next/headers", () => {
  const r = () => (globalThis as unknown as { __request: typeof request }).__request;
  return {
    headers: async () => r().headers,
    cookies: async () => ({
      get: (name: string) => (r().cookies.has(name) ? { name, value: r().cookies.get(name) } : undefined),
      set: (name: string, value: string) => void r().cookies.set(name, value),
      delete: (name: string) => void r().cookies.delete(name),
    }),
  };
});
vi.mock("next/cache", () => ({
  revalidatePath: () => undefined,
  revalidateTag: () => undefined,
  unstable_cache: <T extends (...args: never[]) => unknown>(callback: T): T => callback,
}));
vi.mock("next/navigation", () => ({ redirect: (to: string) => { throw new Error(`REDIRECT ${to}`); } }));

afterAll(async () => {
  const { prisma } = await import("@/lib/prisma");
  await prisma.$disconnect();
  rmSync(dir, { recursive: true, force: true });
});
