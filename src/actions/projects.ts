"use server";

import { z } from "zod";
import { ProjectStatus } from "@/generated/prisma/enums";
import { ActionError, adminAction } from "@/lib/action";
import { logActivity } from "@/lib/activity";
import { checkImage, checkMedia, pickSlug, refreshSite } from "@/lib/content-helpers";
import { PROJECT_STATUS_LABELS } from "@/lib/format";
import { removeUnusedMedia } from "@/lib/media";
import { prisma } from "@/lib/prisma";
import { sanitizeRichText } from "@/lib/sanitize";
import { idSchema } from "@/lib/validations/common";
import { projectSchema } from "@/lib/validations/content";

const bySlug = (slug: string) => prisma.project.findUnique({ where: { slug }, select: { id: true } });

async function prepare(input: z.output<typeof projectSchema>, id?: string) {
  await checkImage(input.coverId, "coverId");
  for (const [index, video] of input.researchVideos.entries()) {
    await checkMedia(video.videoFileId, "VIDEO", `researchVideos.${index}.videoFileId`);
    await checkImage(video.thumbnailId, `researchVideos.${index}.thumbnailId`);
  }
  for (const [index, material] of input.materials.entries()) {
    const file = material.fileId
      ? await prisma.mediaFile.findUnique({ where: { id: material.fileId }, select: { kind: true } })
      : null;
    if (!file || file.kind !== material.mediaKind) {
      throw new ActionError(`Upload a file matching the selected ${material.mediaKind === "PDF" ? "PDF" : "image"} type.`, `materials.${index}.fileId`);
    }
  }
  const { memberIds, publicationIds, researchVideos, materials, ...fields } = input;
  const projectMaterials = materials.map((material, index) => {
    const { fileId } = material;
    if (!fileId) throw new ActionError("Upload a PDF or image for this material.", `materials.${index}.fileId`);
    return { title: material.title, description: material.description, fileId, displayOrder: material.displayOrder };
  });
  return {
    fields: { ...fields, description: sanitizeRichText(fields.description), slug: await pickSlug(fields.slug, fields.title, bySlug, id) },
    members: [...new Set(memberIds)].map((teamMemberId, position) => ({ teamMemberId, position })),
    publications: publicationIds.map((pid) => ({ id: pid })),
    researchVideos,
    materials: projectMaterials,
  };
}

export const createProject = adminAction("content:manage", projectSchema, async (input, admin) => {
  const { fields, members, publications, researchVideos, materials } = await prepare(input);
  const project = await prisma.$transaction(async (tx) => {
    const p = await tx.project.create({
      data: {
        ...fields,
        members: { create: members },
        publications: { connect: publications },
      },
    });
    await tx.researchVideo.createMany({ data: researchVideos.map((video) => ({ ...video, projectId: p.id })) });
    await tx.projectMaterial.createMany({ data: materials.map((material) => ({ ...material, projectId: p.id })) });
    await logActivity(admin, "created", "Project", { id: p.id, label: p.title }, tx);
    return p;
  });
  refreshSite();
  return { id: project.id };
});

export const updateProject = adminAction("content:manage", z.object({ id: idSchema.shape.id, values: projectSchema }), async ({ id, values }, admin) => {
  const before = await prisma.project.findUniqueOrThrow({
    where: { id },
    select: {
      coverId: true,
      materials: { select: { fileId: true } },
      researchVideos: { select: { videoFileId: true, thumbnailId: true } },
    },
  });
  const { fields, members, publications, researchVideos, materials } = await prepare(values, id);
  await prisma.$transaction(async (tx) => {
    await tx.project.update({
      where: { id },
      data: {
        ...fields,
        members: { deleteMany: {}, create: members },
        publications: { set: publications },
      },
    });
    await tx.researchVideo.deleteMany({ where: { projectId: id } });
    await tx.projectMaterial.deleteMany({ where: { projectId: id } });
    await tx.researchVideo.createMany({ data: researchVideos.map((video) => ({ ...video, projectId: id })) });
    await tx.projectMaterial.createMany({ data: materials.map((material) => ({ ...material, projectId: id })) });
    await logActivity(admin, "updated", "Project", { id, label: fields.title }, tx);
  });
  const currentIds = new Set([
    ...researchVideos.flatMap((video) => [video.videoFileId, video.thumbnailId]),
    ...materials.map((material) => material.fileId),
  ].filter((value): value is string => Boolean(value)));
  const previousIds = [
    ...before.materials.map((material) => material.fileId),
    ...before.researchVideos.flatMap((video) => [video.videoFileId, video.thumbnailId]),
  ];
  await removeUnusedMedia([
    before.coverId !== fields.coverId ? before.coverId : null,
    ...previousIds.filter((mediaId): mediaId is string => Boolean(mediaId && !currentIds.has(mediaId))),
  ]);
  refreshSite();
  return { id };
});

export const setProjectStatus = adminAction("content:manage", z.object({ id: idSchema.shape.id, status: z.enum(ProjectStatus) }), async ({ id, status }, admin) => {
  const p = await prisma.project.update({ where: { id }, data: { status } });
  await logActivity(admin, `marked as ${PROJECT_STATUS_LABELS[status].toLowerCase()}`, "Project", { id, label: p.title });
  refreshSite();
});

export const setProjectPublished = adminAction("content:manage", z.object({ id: idSchema.shape.id, published: z.boolean() }), async ({ id, published }, admin) => {
  const p = await prisma.project.update({ where: { id }, data: { published } });
  await logActivity(admin, published ? "published" : "unpublished", "Project", { id, label: p.title });
  refreshSite();
});

export const deleteProject = adminAction("content:manage", idSchema, async ({ id }, admin) => {
  const p = await prisma.$transaction(async (tx) => {
    const before = await tx.project.findUniqueOrThrow({
      where: { id },
      select: {
        title: true,
        coverId: true,
        materials: { select: { fileId: true } },
        researchVideos: { select: { videoFileId: true, thumbnailId: true } },
      },
    });
    await tx.project.delete({ where: { id } });
    await logActivity(admin, "deleted", "Project", { id, label: before.title }, tx);
    return before;
  });
  await removeUnusedMedia([
    p.coverId,
    ...p.materials.map((material) => material.fileId),
    ...p.researchVideos.flatMap((video) => [video.videoFileId, video.thumbnailId]),
  ]);
  refreshSite();
});
