"use server";

import { z } from "zod";
import { ActionError, adminAction } from "@/lib/action";
import { logActivity } from "@/lib/activity";
import { checkImage, checkMedia, pickSlug, refreshSite } from "@/lib/content-helpers";
import { removeUnusedMedia } from "@/lib/media";
import { prisma } from "@/lib/prisma";
import { sanitizeRichText } from "@/lib/sanitize";
import { idSchema } from "@/lib/validations/common";
import { researchAreaSchema } from "@/lib/validations/content";

const bySlug = (slug: string) => prisma.researchArea.findUnique({ where: { slug }, select: { id: true } });

async function prepare(input: z.output<typeof researchAreaSchema>, id?: string) {
  const sameName = await prisma.researchArea.findUnique({ where: { name: input.name }, select: { id: true } });
  if (sameName && sameName.id !== id) throw new ActionError("A research area with this name already exists.", "name");
  await checkImage(input.coverId, "coverId");
  for (const [index, video] of input.researchVideos.entries()) {
    await checkMedia(video.videoFileId, "VIDEO", `researchVideos.${index}.videoFileId`);
    await checkImage(video.thumbnailId, `researchVideos.${index}.thumbnailId`);
  }
  const { researchVideos, ...fields } = input;
  return {
    fields: { ...fields, description: sanitizeRichText(fields.description), slug: await pickSlug(fields.slug, fields.name, bySlug, id) },
    videos: researchVideos,
  };
}

export const createResearchArea = adminAction("content:manage", researchAreaSchema, async (input, admin) => {
  const { fields, videos } = await prepare(input);
  const area = await prisma.$transaction(async (tx) => {
    const a = await tx.researchArea.create({ data: fields });
    await tx.researchVideo.createMany({ data: videos.map((video) => ({ ...video, researchAreaId: a.id })) });
    await logActivity(admin, "created", "Research area", { id: a.id, label: a.name }, tx);
    return a;
  });
  refreshSite();
  return { id: area.id };
});

export const updateResearchArea = adminAction("content:manage", z.object({ id: idSchema.shape.id, values: researchAreaSchema }), async ({ id, values }, admin) => {
  const before = await prisma.researchArea.findUniqueOrThrow({
    where: { id },
    select: { coverId: true, researchVideos: { select: { videoFileId: true, thumbnailId: true } } },
  });
  const { fields, videos } = await prepare(values, id);
  await prisma.$transaction(async (tx) => {
    await tx.researchArea.update({
      where: { id },
      data: fields,
    });
    await tx.researchVideo.deleteMany({ where: { researchAreaId: id } });
    await tx.researchVideo.createMany({ data: videos.map((video) => ({ ...video, researchAreaId: id })) });
    await logActivity(admin, "updated", "Research area", { id, label: fields.name }, tx);
  });
  const currentIds = new Set(videos.flatMap((video) => [video.videoFileId, video.thumbnailId]).filter((value): value is string => Boolean(value)));
  const previousIds = before.researchVideos.flatMap((video) => [video.videoFileId, video.thumbnailId]);
  await removeUnusedMedia([
    before.coverId !== fields.coverId ? before.coverId : null,
    ...previousIds.filter((mediaId): mediaId is string => Boolean(mediaId && !currentIds.has(mediaId))),
  ]);
  refreshSite();
  return { id };
});

export const setResearchAreaPublished = adminAction("content:manage", z.object({ id: idSchema.shape.id, published: z.boolean() }), async ({ id, published }, admin) => {
  const a = await prisma.researchArea.update({ where: { id }, data: { published } });
  await logActivity(admin, published ? "published" : "unpublished", "Research area", { id, label: a.name });
  refreshSite();
});

export const deleteResearchArea = adminAction("content:manage", idSchema, async ({ id }, admin) => {
  const a = await prisma.$transaction(async (tx) => {
    const before = await tx.researchArea.findUniqueOrThrow({
      where: { id },
      select: { id: true, name: true, coverId: true, researchVideos: { select: { videoFileId: true, thumbnailId: true } } },
    });
    await tx.researchArea.delete({ where: { id } });
    await logActivity(admin, "deleted", "Research area", { id, label: before.name }, tx);
    return before;
  });
  await removeUnusedMedia([a.coverId, ...a.researchVideos.flatMap((video) => [video.videoFileId, video.thumbnailId])]);
  refreshSite();
});
