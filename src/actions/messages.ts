"use server";

import { z } from "zod";
import { adminAction } from "@/lib/action";
import { logActivity } from "@/lib/activity";
import { refreshSite } from "@/lib/content-helpers";
import { prisma } from "@/lib/prisma";
import { idSchema } from "@/lib/validations/common";

export const setMessageRead = adminAction("messages:manage", z.object({ id: idSchema.shape.id, isRead: z.boolean() }), async ({ id, isRead }) => {
  await prisma.contactMessage.update({ where: { id }, data: { isRead } });
  refreshSite();
});

export const setMessageArchived = adminAction("messages:manage", z.object({ id: idSchema.shape.id, archived: z.boolean() }), async ({ id, archived }, admin) => {
  const m = await prisma.contactMessage.update({ where: { id }, data: archived ? { archivedAt: new Date(), isRead: true } : { archivedAt: null } });
  await logActivity(admin, archived ? "archived" : "restored", "Message", { id, label: m.subject });
  refreshSite();
});

export const deleteMessage = adminAction("messages:delete", idSchema, async ({ id }, admin) => {
  const m = await prisma.contactMessage.delete({ where: { id } });
  await logActivity(admin, "deleted", "Message", { id, label: m.subject });
  refreshSite();
});
