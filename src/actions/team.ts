"use server";

import { z } from "zod";
import { adminAction } from "@/lib/action";
import { logActivity } from "@/lib/activity";
import { checkImage, pickSlug, refreshSite } from "@/lib/content-helpers";
import { removeUnusedMedia } from "@/lib/media";
import { prisma } from "@/lib/prisma";
import { idSchema } from "@/lib/validations/common";
import { teamMemberSchema } from "@/lib/validations/content";

const bySlug = (slug: string) => prisma.teamMember.findUnique({ where: { slug }, select: { id: true } });

async function prepare(input: z.output<typeof teamMemberSchema>, id?: string) {
  await checkImage(input.photoId, "photoId");
  return { ...input, slug: await pickSlug(input.slug, input.name, bySlug, id) };
}

export const createTeamMember = adminAction("content:manage", teamMemberSchema, async (input, admin) => {
  const data = await prepare(input);
  const member = await prisma.$transaction(async (tx) => {
    const m = await tx.teamMember.create({ data });
    await logActivity(admin, "created", "Team member", { id: m.id, label: m.name }, tx);
    return m;
  });
  refreshSite();
  return { id: member.id };
});

export const updateTeamMember = adminAction("content:manage", z.object({ id: idSchema.shape.id, values: teamMemberSchema }), async ({ id, values }, admin) => {
  const before = await prisma.teamMember.findUniqueOrThrow({ where: { id }, select: { photoId: true } });
  const data = await prepare(values, id);
  await prisma.$transaction(async (tx) => {
    await tx.teamMember.update({ where: { id }, data });
    // Keep the name on their papers in step with their profile.
    await tx.author.updateMany({ where: { teamMemberId: id }, data: { name: data.name } });
    await logActivity(admin, "updated", "Team member", { id, label: data.name }, tx);
  });
  if (before.photoId !== data.photoId) await removeUnusedMedia([before.photoId]);
  refreshSite();
  return { id };
});

/** Their papers keep the author name; only the profile and its links are removed. */
export const deleteTeamMember = adminAction("content:manage", idSchema, async ({ id }, admin) => {
  const m = await prisma.$transaction(async (tx) => {
    const removed = await tx.teamMember.delete({ where: { id } });
    await logActivity(admin, "deleted", "Team member", { id, label: removed.name }, tx);
    return removed;
  });
  await removeUnusedMedia([m.photoId]);
  refreshSite();
});
