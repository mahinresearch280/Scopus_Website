import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { env } from "./env";
import { prisma } from "./prisma";

export const LIMITS = {
  loginPerAccount: { max: 8, windowMs: 15 * 60_000 },
  loginPerClient: { max: 20, windowMs: 15 * 60_000 },
  contactPerClient: { max: 5, windowMs: 60 * 60_000 },
  contactPerEmail: { max: 5, windowMs: 60 * 60_000 },
  contactGlobal: { max: 60, windowMs: 60 * 60_000 },
  applicationPerClient: { max: 5, windowMs: 60 * 60_000 },
  applicationPerEmail: { max: 3, windowMs: 24 * 60 * 60_000 },
  applicationGlobal: { max: 100, windowMs: 60 * 60_000 },
  uploadPerAdmin: { max: 60, windowMs: 10 * 60_000 },
} as const;

/** Addresses and emails are stored only as keyed hashes. */
export function hashKey(value: string): string {
  return createHmac("sha256", env().APP_SECRET).update(value).digest("base64url").slice(0, 32);
}

/**
 * Identify the caller, or null when that is impossible. X-Forwarded-For is only believed when
 * TRUST_PROXY says a proxy sets it; otherwise anyone could send a new address with each request.
 * Per-account and site-wide limits still apply when this returns null.
 */
export async function clientKey(): Promise<string | null> {
  if (!env().TRUST_PROXY) return null;
  const h = await headers();
  const address = h.get("x-forwarded-for")?.split(",").at(-1)?.trim() || h.get("x-real-ip");
  return address ? hashKey(address) : null;
}

/** Count one attempt. Returns false once the limit for the current window is used up. */
export async function consume(name: keyof typeof LIMITS, subject: string): Promise<boolean> {
  const { max, windowMs } = LIMITS[name];
  const key = `${name}:${subject}`;
  const now = new Date();
  return prisma.$transaction(async (tx) => {
    await tx.rateLimit.deleteMany({ where: { resetAt: { lte: now } } });
    const row = await tx.rateLimit.upsert({
      where: { key },
      create: { key, count: 1, resetAt: new Date(now.getTime() + windowMs) },
      update: { count: { increment: 1 } },
    });
    return row.count <= max;
  });
}

export async function clearLimit(name: keyof typeof LIMITS, subject: string) {
  await prisma.rateLimit.deleteMany({ where: { key: `${name}:${subject}` } });
}
