"use server";

import { Prisma } from "@/generated/prisma/client";
import { MediaKind } from "@/generated/prisma/enums";
import { fieldErrorsOf, type ActionResult } from "@/lib/action-result";
import { sendApplicationConfirmation, type ApplicationEmailDelivery } from "@/lib/contact-email";
import { MAX_CV_BYTES, removeUnusedMedia, saveUpload, UploadError } from "@/lib/media";
import { prisma } from "@/lib/prisma";
import { clientKey, consume, hashKey } from "@/lib/rate-limit";
import { applicationSchema } from "@/lib/validations/application";

const MIN_FILL_MS = 2500;

export async function submitResearchApplication(formData: FormData): Promise<ActionResult<ApplicationEmailDelivery>> {
  const text = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
  };
  const parsed = applicationSchema.safeParse({
    name: text("name"),
    email: text("email"),
    phone: text("phone"),
    institution: text("institution"),
    department: text("department"),
    academicYear: text("academicYear"),
    projectId: text("projectId"),
    positionId: text("positionId"),
    skills: text("skills"),
    weeklyHours: text("weeklyHours"),
    motivation: text("motivation"),
    githubUrl: text("githubUrl"),
    scholarUrl: text("scholarUrl"),
    consent: formData.get("consent") === "on",
    website: text("website"),
    startedAt: text("startedAt"),
  });
  if (!parsed.success) {
    return { ok: false, error: "Some fields need attention.", fieldErrors: fieldErrorsOf(parsed.error) };
  }

  const { website, startedAt, consent, ...application } = parsed.data;
  const { projectId, ...applicationFields } = application;
  if (website || Date.now() - startedAt < MIN_FILL_MS) {
    return { ok: true, data: { enabled: false, sent: false } };
  }
  if (!consent) {
    return { ok: false, error: "Consent is required before submitting." };
  }

  const file = formData.get("cv");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Attach your CV as a PDF.", fieldErrors: { cv: "Attach your CV as a PDF." } };
  }
  if (file.size > MAX_CV_BYTES) {
    return { ok: false, error: "Your CV must be 5 MB or smaller.", fieldErrors: { cv: "Your CV must be 5 MB or smaller." } };
  }
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    return { ok: false, error: "Your CV must be a PDF file.", fieldErrors: { cv: "Your CV must be a PDF file." } };
  }

  const position = await prisma.authorPosition.findFirst({
    where: {
      id: application.positionId,
      recruitmentProjectId: application.projectId,
      status: "OPEN",
      recruitmentProject: { is: { published: true, status: "RECRUITING" } },
    },
    select: {
      id: true,
      recruitmentProject: {
        select: {
          title: true,
          recruitmentClosesAt: true,
          targetConference: { select: { abstractDeadlineAt: true } },
        },
      },
    },
  });
  if (!position) {
    return { ok: false, error: "This position is no longer open. Refresh the page to see current opportunities." };
  }

  const now = new Date();
  const closesAt = position.recruitmentProject.recruitmentClosesAt;
  const abstractDeadlineAt = position.recruitmentProject.targetConference?.abstractDeadlineAt;
  if ((closesAt && closesAt <= now) || (abstractDeadlineAt && (!closesAt || closesAt >= abstractDeadlineAt))) {
    return { ok: false, error: "Recruitment for this project is closed." };
  }

  const emailNormalized = application.email.trim().toLowerCase();
  const existing = await prisma.researchApplication.findUnique({
    where: { positionId_emailNormalized: { positionId: position.id, emailNormalized } },
    select: { id: true },
  });
  if (existing) {
    return { ok: false, error: "You have already applied for this position." };
  }

  const client = await clientKey();
  const allowed =
    (!client || (await consume("applicationPerClient", client))) &&
    (await consume("applicationPerEmail", hashKey(emailNormalized))) &&
    (await consume("applicationGlobal", "all"));
  if (!allowed) {
    return { ok: false, error: "Too many applications have been submitted recently. Please try again later." };
  }

  let cvId: string | undefined;
  try {
    const savedCv = await saveUpload({
      data: Buffer.from(await file.arrayBuffer()),
      name: file.name,
      kind: MediaKind.CV,
    });
    cvId = savedCv.id;
  } catch (error) {
    if (error instanceof UploadError) {
      return { ok: false, error: error.message, fieldErrors: { cv: error.message } };
    }
    console.error("[application] CV upload failed", error);
    return { ok: false, error: "The CV could not be saved. Please try again." };
  }

  try {
    await prisma.researchApplication.create({
      data: {
        ...applicationFields,
        recruitmentProjectId: projectId,
        emailNormalized,
        cvId,
        consentAt: now,
      },
    });
  } catch (error) {
    try {
      await removeUnusedMedia([cvId]);
    } catch (cleanupError) {
      console.error("[application] unused CV cleanup failed", cleanupError);
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { ok: false, error: "You have already applied for this position." };
    }
    console.error("[application] submission failed", error);
    return { ok: false, error: "Your application could not be saved. Please try again." };
  }

  return { ok: true, data: await sendApplicationConfirmation(application.name, application.email, position.recruitmentProject.title) };
}
