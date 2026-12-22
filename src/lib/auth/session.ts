import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Role } from "@/generated/prisma/enums";
import { env } from "../env";
import { prisma } from "../prisma";

export const SESSION_COOKIE = "scopus_session";
const SESSION_MS = 12 * 60 * 60 * 1000;

export interface CurrentAdmin {
  id: string;
  name: string;
  email: string;
  role: Role;
  sessionId: string;
}

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(adminId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_MS);
  await prisma.session.deleteMany({ where: { expiresAt: { lte: new Date() } } });
  await prisma.session.create({ data: { adminId, tokenHash: hashToken(token), expiresAt } });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env().SITE_URL.startsWith("https://"),
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  jar.delete(SESSION_COOKIE);
}

/** Uncached lookup, for Server Actions and tests. Deactivated accounts are treated as signed out. */
export async function readSession(): Promise<CurrentAdmin | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { id: true, expiresAt: true, admin: { select: { id: true, name: true, email: true, role: true, isActive: true } } },
  });
  if (!session || session.expiresAt <= new Date() || !session.admin.isActive) return null;
  const { id, name, email, role } = session.admin;
  return { id, name, email, role, sessionId: session.id };
}

/** Cached for the length of one render, so layouts and pages share a single query. */
export const getCurrentAdmin = cache(readSession);
