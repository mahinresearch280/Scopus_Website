"use server";

import type { Prisma } from "@/generated/prisma/client";
import { ActionError, adminAction } from "@/lib/action";
import { logActivity } from "@/lib/activity";
import { hashPassword } from "@/lib/auth/password";
import { refreshSite } from "@/lib/content-helpers";
import { prisma } from "@/lib/prisma";
import { createUserSchema, updateUserSchema } from "@/lib/validations/admin";
import { idSchema } from "@/lib/validations/common";

/** Checked inside the transaction, after the change, so two edits at once cannot remove everyone. */
async function assertSuperAdminRemains(tx: Prisma.TransactionClient) {
  const left = await tx.admin.count({ where: { role: "SUPER_ADMIN", isActive: true } });
  if (left === 0) throw new ActionError("There must always be at least one active super admin.");
}

async function assertEmailFree(email: string, id?: string) {
  const other = await prisma.admin.findUnique({ where: { email }, select: { id: true } });
  if (other && other.id !== id) throw new ActionError("Another account uses this email.", "email");
}

export const createUser = adminAction("users:manage", createUserSchema, async ({ password, ...data }, admin) => {
  await assertEmailFree(data.email);
  const passwordHash = await hashPassword(password);
  await prisma.$transaction(async (tx) => {
    const user = await tx.admin.create({ data: { ...data, passwordHash } });
    await logActivity(admin, "created", "Admin user", { id: user.id, label: user.email }, tx);
  });
  refreshSite();
});

export const updateUser = adminAction("users:manage", updateUserSchema, async ({ id, password, ...data }, admin) => {
  if (id === admin.id && (data.role !== admin.role || !data.isActive)) {
    throw new ActionError("You cannot change your own role or deactivate yourself.");
  }
  await assertEmailFree(data.email, id);
  const passwordHash = password ? await hashPassword(password) : undefined;
  await prisma.$transaction(async (tx) => {
    const before = await tx.admin.findUniqueOrThrow({ where: { id } });
    await tx.admin.update({ where: { id }, data: { ...data, ...(passwordHash ? { passwordHash } : {}) } });
    await assertSuperAdminRemains(tx);
    // A new password, role or status takes effect now, not when their session expires.
    if (passwordHash || before.role !== data.role || !data.isActive) {
      await tx.session.deleteMany({ where: { adminId: id, id: { not: admin.sessionId } } });
    }
    await logActivity(admin, passwordHash ? "updated and reset the password of" : "updated", "Admin user", { id, label: data.email }, tx);
  });
  refreshSite();
});

export const deleteUser = adminAction("users:manage", idSchema, async ({ id }, admin) => {
  if (id === admin.id) throw new ActionError("You cannot delete your own account.");
  await prisma.$transaction(async (tx) => {
    const user = await tx.admin.delete({ where: { id } });
    await assertSuperAdminRemains(tx);
    await logActivity(admin, "deleted", "Admin user", { id, label: user.email }, tx);
  });
  refreshSite();
});
