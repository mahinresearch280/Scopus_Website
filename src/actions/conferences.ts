"use server";

import { z } from "zod";
import { adminAction, ActionError } from "@/lib/action";
import { logActivity } from "@/lib/activity";
import { pickSlug, refreshSite } from "@/lib/content-helpers";
import { prisma } from "@/lib/prisma";
import { idSchema } from "@/lib/validations/common";
import { conferenceSchema } from "@/lib/validations/recruitment";

const conferenceBySlug = (slug: string) => prisma.conference.findUnique({ where: { slug }, select: { id: true } });
const saveSchema = z.object({
  values: conferenceSchema,
  officialCallVerified: z.boolean(),
});

function assertVerified(input: z.output<typeof conferenceSchema>, officialCallVerified: boolean) {
  if (!input.published) return;
  if (!officialCallVerified) throw new ActionError("Re-check the official call before publishing.", "officialCallVerified");
  if (!input.lastVerifiedAt) throw new ActionError("Set the last-verified date before publishing.", "lastVerifiedAt");
  if (!input.areaIds.length) throw new ActionError("Select at least one research area before publishing.", "areaIds");
}

export const createConference = adminAction("content:manage", saveSchema, async ({ values, officialCallVerified }, admin) => {
  assertVerified(values, officialCallVerified);
  const slug = await pickSlug(values.slug, values.name, conferenceBySlug);
  const { areaIds, ...fields } = values;
  const conference = await prisma.$transaction(async (tx) => {
    const created = await tx.conference.create({
      data: { ...fields, slug, areas: { create: areaIds.map((areaId) => ({ areaId })) } },
    });
    await logActivity(admin, "created", "Conference", { id: created.id, label: created.name }, tx);
    return created;
  });
  refreshSite();
  return { id: conference.id };
});

export const updateConference = adminAction(
  "content:manage",
  z.object({ id: idSchema.shape.id, ...saveSchema.shape }),
  async ({ id, values, officialCallVerified }, admin) => {
    assertVerified(values, officialCallVerified);
    const slug = await pickSlug(values.slug, values.name, conferenceBySlug, id);
    const { areaIds, ...fields } = values;
    await prisma.$transaction(async (tx) => {
      await tx.conference.update({
        where: { id },
        data: {
          ...fields,
          slug,
          areas: { deleteMany: {}, create: areaIds.map((areaId) => ({ areaId })) },
        },
      });
      await logActivity(admin, values.published ? "updated" : "unpublished or updated", "Conference", { id, label: values.name }, tx);
    });
    refreshSite();
    return { id };
  },
);

