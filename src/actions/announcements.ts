"use server";

import { z } from "zod";
import { ActionError, adminAction } from "@/lib/action";
import { logActivity } from "@/lib/activity";
import { checkImage, pickSlug, refreshSite } from "@/lib/content-helpers";
import { todayISO } from "@/lib/format";
import { removeUnusedMedia } from "@/lib/media";
import { prisma } from "@/lib/prisma";
import { sanitizeRichText } from "@/lib/sanitize";
import { idSchema } from "@/lib/validations/common";
import { announcementSchema } from "@/lib/validations/content";

const bySlug = (slug: string) => prisma.announcement.findUnique({ where: { slug }, select: { id: true } });
const today = () => new Date(`${todayISO()}T00:00:00.000Z`);

async function prepare(input: z.output<typeof announcementSchema>, id?: string) {
  await checkImage(input.coverId, "coverId");
  return {
    ...input,
    content: sanitizeRichText(input.content) ?? "",
    publishedAt: input.publishedAt ?? (input.published ? today() : null),
    slug: await pickSlug(input.slug, input.title, bySlug, id),
  };
}

export const createAnnouncement = adminAction("content:manage", announcementSchema, async (input, admin) => {
  const data = await prepare(input);
  const item = await prisma.$transaction(async (tx) => {
    const a = await tx.announcement.create({ data: { ...data, createdById: admin.id } });
    await logActivity(admin, data.published ? "created and published" : "created", "Announcement", { id: a.id, label: a.title }, tx);
    return a;
  });
  refreshSite();
  return { id: item.id };
});

export const updateAnnouncement = adminAction("content:manage", z.object({ id: idSchema.shape.id, values: announcementSchema }), async ({ id, values }, admin) => {
  const before = await prisma.announcement.findUniqueOrThrow({ where: { id }, select: { coverId: true } });
  const data = await prepare(values, id);
  await prisma.$transaction(async (tx) => {
    await tx.announcement.update({ where: { id }, data });
    await logActivity(admin, "updated", "Announcement", { id, label: data.title }, tx);
  });
  if (before.coverId !== data.coverId) await removeUnusedMedia([before.coverId]);
  refreshSite();
  return { id };
});

export const setAnnouncementPublished = adminAction("content:manage", z.object({ id: idSchema.shape.id, published: z.boolean() }), async ({ id, published }, admin) => {
  const current = await prisma.announcement.findUniqueOrThrow({ where: { id } });
  if (published && !current.content) throw new ActionError("Write some content before publishing.");
  await prisma.announcement.update({ where: { id }, data: { published, publishedAt: published ? (current.publishedAt ?? today()) : current.publishedAt } });
  await logActivity(admin, published ? "published" : "unpublished", "Announcement", { id, label: current.title });
  refreshSite();
});

export const setAnnouncementFeatured = adminAction("content:manage", z.object({ id: idSchema.shape.id, featured: z.boolean() }), async ({ id, featured }, admin) => {
  const a = await prisma.announcement.update({ where: { id }, data: { featured } });
  await logActivity(admin, featured ? "featured" : "stopped featuring", "Announcement", { id, label: a.title });
  refreshSite();
});

export const deleteAnnouncement = adminAction("content:manage", idSchema, async ({ id }, admin) => {
  const a = await prisma.$transaction(async (tx) => {
    const removed = await tx.announcement.delete({ where: { id } });
    await logActivity(admin, "deleted", "Announcement", { id, label: removed.title }, tx);
    return removed;
  });
  await removeUnusedMedia([a.coverId]);
  refreshSite();
});
