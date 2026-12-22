"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { ActionError, adminAction } from "@/lib/action";
import { fieldErrorsOf, type ActionResult } from "@/lib/action-result";
import { logActivity } from "@/lib/activity";
import { hashPassword, verifyAgainstDecoy, verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession, readSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { clearLimit, clientKey, consume, hashKey } from "@/lib/rate-limit";
import { changePasswordSchema, loginSchema, profileSchema, type LoginInput } from "@/lib/validations/admin";

export async function login(raw: LoginInput): Promise<ActionResult<null>> {
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Check your email and password.", fieldErrors: fieldErrorsOf(parsed.error) };
  const { email, password } = parsed.data;

  const account = hashKey(email);
  const client = await clientKey();
  const allowed = (await consume("loginPerAccount", account)) && (!client || (await consume("loginPerClient", client)));
  if (!allowed) return { ok: false, error: "Too many attempts. Wait 15 minutes and try again." };

  const admin = await prisma.admin.findUnique({ where: { email } });
  const valid = admin ? await verifyPassword(admin.passwordHash, password) : await verifyAgainstDecoy(password);
  // One message for every failure, so this form does not reveal which accounts exist.
  if (!admin || !valid || !admin.isActive) return { ok: false, error: "That email and password do not match an active account." };

  await clearLimit("loginPerAccount", account);
  await createSession(admin.id);
  await prisma.admin.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
  await logActivity(admin, "signed in", "Account", { id: admin.id, label: admin.email });
  return { ok: true, data: null };
}

export async function logout() {
  const admin = await readSession();
  if (admin) await logActivity(admin, "signed out", "Account", { id: admin.id, label: admin.email });
  await destroySession();
  redirect("/admin/login");
}

async function checkCurrentPassword(adminId: string, password: string) {
  const { passwordHash } = await prisma.admin.findUniqueOrThrow({ where: { id: adminId }, select: { passwordHash: true } });
  // Limited like sign-in, so an unattended session cannot be used to guess the password.
  if (!(await consume("loginPerAccount", `confirm:${adminId}`))) throw new ActionError("Too many attempts. Wait 15 minutes and try again.");
  if (!(await verifyPassword(passwordHash, password))) throw new ActionError("This is not your current password.", "currentPassword");
  await clearLimit("loginPerAccount", `confirm:${adminId}`);
}

export const updateProfile = adminAction(null, profileSchema, async (input, admin) => {
  if (input.email !== admin.email) {
    await checkCurrentPassword(admin.id, input.currentPassword);
    const taken = await prisma.admin.findUnique({ where: { email: input.email }, select: { id: true } });
    if (taken) throw new ActionError("Another account uses this email.", "email");
  }
  await prisma.admin.update({ where: { id: admin.id }, data: { name: input.name, email: input.email } });
  await logActivity({ id: admin.id, name: input.name }, "updated their profile", "Account", { id: admin.id, label: input.email });
});

export const changePassword = adminAction(null, changePasswordSchema, async (input, admin) => {
  await checkCurrentPassword(admin.id, input.currentPassword);
  const passwordHash = await hashPassword(input.newPassword);
  await prisma.$transaction(async (tx) => {
    await tx.admin.update({ where: { id: admin.id }, data: { passwordHash } });
    await tx.session.deleteMany({ where: { adminId: admin.id, id: { not: admin.sessionId } } });
    await logActivity(admin, "changed their password", "Account", { id: admin.id, label: admin.email }, tx);
  });
});

export const signOutOtherSessions = adminAction(null, z.object({}), async (_input, admin) => {
  const { count } = await prisma.session.deleteMany({ where: { adminId: admin.id, id: { not: admin.sessionId } } });
  return count;
});
