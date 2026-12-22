"use server";

import { z } from "zod";
import { ApplicationStatus } from "@/generated/prisma/enums";
import { adminAction, ActionError } from "@/lib/action";
import { logActivity } from "@/lib/activity";
import { pickSlug, refreshSite } from "@/lib/content-helpers";
import { removeUnusedMedia } from "@/lib/media";
import { prisma } from "@/lib/prisma";
import { idSchema, optionalText } from "@/lib/validations/common";
import { authorPositionSchema, recruitmentProjectSchema } from "@/lib/validations/recruitment";

const projectBySlug = (slug: string) => prisma.recruitmentProject.findUnique({ where: { slug }, select: { id: true } });

async function validateRecruitingPublication(
  input: z.output<typeof recruitmentProjectSchema>,
  currentId?: string,
) {
  if (!input.published || input.status !== "RECRUITING") return;
  if (!input.highlightTasks || !input.requiredSkills || !input.weeklyHours || !input.internalDeadlineAt || !input.recruitmentClosesAt) {
    throw new ActionError("Add public highlights, required skills, weekly hours, and deadlines before opening recruitment.");
  }
  if (input.recruitmentClosesAt <= new Date()) {
    throw new ActionError("The recruitment deadline must be in the future.", "recruitmentClosesAt");
  }

  const conference = input.targetConferenceId
    ? await prisma.conference.findUnique({
        where: { id: input.targetConferenceId },
        select: { published: true, abstractDeadlineAt: true },
      })
    : null;
  if (input.targetConferenceId && !conference) throw new ActionError("The selected conference no longer exists.", "targetConferenceId");
  if (conference && !conference.published) throw new ActionError("Publish the target conference before opening recruitment.", "targetConferenceId");
  if (conference?.abstractDeadlineAt && input.recruitmentClosesAt >= conference.abstractDeadlineAt) {
    throw new ActionError("Recruitment must close before the conference abstract deadline.", "recruitmentClosesAt");
  }

  const [openPositions, otherRecruitingProjects] = await Promise.all([
    currentId ? prisma.authorPosition.count({ where: { recruitmentProjectId: currentId, status: "OPEN" } }) : Promise.resolve(0),
    prisma.recruitmentProject.count({
      where: {
        researchAreaId: input.researchAreaId,
        published: true,
        status: "RECRUITING",
        OR: [{ recruitmentClosesAt: null }, { recruitmentClosesAt: { gt: new Date() } }],
        ...(currentId ? { id: { not: currentId } } : {}),
      },
    }),
  ]);
  if (openPositions < 1) throw new ActionError("Add at least one open author position before publishing recruitment.");
  if (otherRecruitingProjects >= 2) throw new ActionError("At most two projects per area can recruit at the same time.", "status");
}

export const createRecruitmentProject = adminAction("content:manage", recruitmentProjectSchema, async (input, admin) => {
  const slug = await pickSlug(input.slug, input.title, projectBySlug);
  const fields = { ...input, slug };
  await validateRecruitingPublication(fields);
  const project = await prisma.$transaction(async (tx) => {
    const created = await tx.recruitmentProject.create({ data: fields });
    await logActivity(admin, "created", "Recruitment project", { id: created.id, label: created.title }, tx);
    return created;
  });
  refreshSite();
  return { id: project.id };
});

export const updateRecruitmentProject = adminAction(
  "content:manage",
  z.object({ id: idSchema.shape.id, values: recruitmentProjectSchema }),
  async ({ id, values }, admin) => {
    const slug = await pickSlug(values.slug, values.title, projectBySlug, id);
    const fields = { ...values, slug };
    await validateRecruitingPublication(fields, id);
    await prisma.$transaction(async (tx) => {
      await tx.recruitmentProject.update({ where: { id }, data: fields });
      await logActivity(admin, "updated", "Recruitment project", { id, label: fields.title }, tx);
    });
    refreshSite();
    return { id };
  },
);

export const closeRecruitmentProject = adminAction("content:manage", idSchema, async ({ id }, admin) => {
  const project = await prisma.$transaction(async (tx) => {
    const closed = await tx.recruitmentProject.update({ where: { id }, data: { status: "CLOSED" } });
    await logActivity(admin, "closed recruitment", "Recruitment project", { id, label: closed.title }, tx);
    return closed;
  });
  refreshSite();
  return { id: project.id };
});

export const createAuthorPosition = adminAction("content:manage", authorPositionSchema, async (input, admin) => {
  const project = await prisma.recruitmentProject.findUniqueOrThrow({
    where: { id: input.recruitmentProjectId },
    select: { id: true, title: true },
  });
  const { recruitmentProjectId, displayName, displayRole, ...rest } = input;
  const position = await prisma.$transaction(async (tx) => {
    const created = await tx.authorPosition.create({
      data: {
        ...rest,
        recruitmentProjectId,
        displayName: input.listedConsent ? displayName : null,
        displayRole: input.listedConsent ? displayRole : null,
      },
    });
    await logActivity(admin, "created position for", "Author position", { id: created.id, label: project.title }, tx);
    return created;
  });
  refreshSite();
  return { id: position.id };
});

export const updateAuthorPosition = adminAction(
  "content:manage",
  z.object({ id: idSchema.shape.id, values: authorPositionSchema }),
  async ({ id, values }, admin) => {
    const before = await prisma.authorPosition.findUniqueOrThrow({
      where: { id },
      select: {
        status: true,
        recruitmentProjectId: true,
        _count: { select: { applications: true } },
        recruitmentProject: { select: { title: true } },
      },
    });
    if (before.status === "FILLED") throw new ActionError("A filled position can only be changed through its accepted application.");
    if (before.recruitmentProjectId !== values.recruitmentProjectId && before._count.applications > 0) {
      throw new ActionError("A position with applications cannot be moved to another project.");
    }
    const { recruitmentProjectId, displayName, displayRole, ...rest } = values;
    await prisma.$transaction(async (tx) => {
      await tx.authorPosition.update({
        where: { id },
        data: {
          ...rest,
          recruitmentProjectId,
          displayName: values.listedConsent ? displayName : null,
          displayRole: values.listedConsent ? displayRole : null,
        },
      });
      await logActivity(admin, "updated", "Author position", { id, label: before.recruitmentProject.title }, tx);
    });
    refreshSite();
    return { id };
  },
);

export const deleteAuthorPosition = adminAction("content:manage", idSchema, async ({ id }, admin) => {
  const position = await prisma.authorPosition.findUniqueOrThrow({
    where: { id },
    include: { _count: { select: { applications: true } }, recruitmentProject: { select: { title: true } } },
  });
  if (position.status === "FILLED") throw new ActionError("Reopen a filled position through its accepted application before deleting it.");
  if (position._count.applications > 0) throw new ActionError("This position has applications. Keep it for the review record.");
  await prisma.$transaction(async (tx) => {
    await tx.authorPosition.delete({ where: { id } });
    await logActivity(admin, "deleted", "Author position", { id, label: position.recruitmentProject.title }, tx);
  });
  refreshSite();
});

const reviewSchema = z.object({
  id: idSchema.shape.id,
  status: z.enum(ApplicationStatus),
  privateNotes: optionalText(5000),
  confirmAcceptance: z.boolean(),
});

export const reviewResearchApplication = adminAction("content:manage", reviewSchema, async (input, admin) => {
  const application = await prisma.researchApplication.findUniqueOrThrow({
    where: { id: input.id },
    select: {
      id: true,
      name: true,
      status: true,
      positionId: true,
      recruitmentProject: { select: { title: true } },
      position: { select: { status: true, filledByApplicationId: true } },
    },
  });
  if (input.status === "ACCEPTED" && !input.confirmAcceptance) {
    throw new ActionError("Confirm that accepting this applicant will fill the position.", "confirmAcceptance");
  }
  if (input.status === "ACCEPTED" && (
    (application.position.filledByApplicationId && application.position.filledByApplicationId !== application.id) ||
    (application.position.status === "FILLED" && application.position.filledByApplicationId !== application.id)
  )) {
    throw new ActionError("Another accepted application has already filled this position.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.researchApplication.update({
      where: { id: application.id },
      data: { status: input.status, privateNotes: input.privateNotes },
    });
    if (input.status === "ACCEPTED") {
      await tx.authorPosition.update({
        where: { id: application.positionId },
        data: { status: "FILLED", filledByApplicationId: application.id },
      });
    } else if (application.position.filledByApplicationId === application.id) {
      await tx.authorPosition.update({
        where: { id: application.positionId },
        data: { status: "OPEN", filledByApplicationId: null },
      });
    }
    await logActivity(admin, `marked application ${input.status.toLowerCase()}`, "Research application", { id: application.id, label: application.name }, tx);
  });
  refreshSite();
});

export const deleteResearchApplication = adminAction("content:manage", idSchema, async ({ id }, admin) => {
  const application = await prisma.researchApplication.findUniqueOrThrow({
    where: { id },
    select: { id: true, name: true, cvId: true, positionId: true, position: { select: { filledByApplicationId: true } } },
  });
  await prisma.$transaction(async (tx) => {
    if (application.position.filledByApplicationId === application.id) {
      await tx.authorPosition.update({
        where: { id: application.positionId },
        data: { status: "OPEN", filledByApplicationId: null },
      });
    }
    await tx.researchApplication.delete({ where: { id } });
    await logActivity(admin, "deleted", "Research application", { id, label: application.name }, tx);
  });
  await removeUnusedMedia([application.cvId]);
  refreshSite();
});

