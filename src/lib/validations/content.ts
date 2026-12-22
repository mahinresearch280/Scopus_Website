import { z } from "zod";
import { ProjectStatus, TeamCategory } from "@/generated/prisma/enums";
import { mediaId, optionalDate, optionalEmail, optionalText, optionalUrl, order, requiredText, richText, slugField } from "./common";
import { isSupportedVideoUrl } from "../video-url";

const profileLinks = optionalText(5000).superRefine((value, ctx) => {
  if (!value) return;
  value.split(/\r?\n/).forEach((line, index) => {
    if (!line.trim()) return;
    const separator = line.indexOf("|");
    const label = line.slice(0, separator).trim();
    const url = line.slice(separator + 1).trim();
    let isHttpUrl = false;
    try {
      isHttpUrl = ["http:", "https:"].includes(new URL(url).protocol);
    } catch {}
    if (separator < 1 || !label || !isHttpUrl) {
      ctx.addIssue({ code: "custom", message: `Use "Label | https://..." on line ${index + 1}.` });
    }
  });
});

const researchVideoSchema = z.object({
  title: requiredText("Video title", 200),
  description: optionalText(2000),
  externalUrl: z.string().trim().max(2048).nullish().transform((value) => value || null)
    .refine((value) => value === null || isSupportedVideoUrl(value), "Use a public YouTube or Vimeo video URL."),
  videoFileId: mediaId,
  thumbnailId: mediaId,
  displayOrder: order,
  published: z.boolean(),
}).superRefine((video, ctx) => {
  if (Boolean(video.videoFileId) === Boolean(video.externalUrl)) {
    ctx.addIssue({ code: "custom", path: ["externalUrl"], message: "Choose either an uploaded video or a YouTube/Vimeo URL." });
  }
});
export type ResearchVideoInput = z.input<typeof researchVideoSchema>;

const projectMaterialSchema = z.object({
  title: requiredText("Material title", 200),
  description: optionalText(2000),
  mediaKind: z.enum(["IMAGE", "PDF"]),
  fileId: mediaId.refine(Boolean, "Upload a PDF or image for this material."),
  displayOrder: order,
});
export type ProjectMaterialInput = z.input<typeof projectMaterialSchema>;

export const researchAreaSchema = z.object({
  name: requiredText("Name", 120),
  slug: slugField,
  summary: requiredText("Summary", 300),
  description: richText,
  icon: z.string().max(40),
  coverId: mediaId,
  displayOrder: order,
  published: z.boolean(),
  researchVideos: z.array(researchVideoSchema).max(20, "Add at most 20 videos to a research area.").default([]),
});
export type ResearchAreaInput = z.input<typeof researchAreaSchema>;

export const projectSchema = z
  .object({
    title: requiredText("Title", 200),
    slug: slugField,
    summary: requiredText("Summary", 400),
    description: richText,
    objectives: optionalText(5000),
    status: z.enum(ProjectStatus),
    researchAreaId: z.string().max(40).nullish().transform((v) => v || null),
    startDate: optionalDate,
    endDate: optionalDate,
    memberIds: z.array(z.string().max(40)).max(100),
    publicationIds: z.array(z.string().max(40)).max(200),
    coverId: mediaId,
    published: z.boolean(),
    researchVideos: z.array(researchVideoSchema).max(20, "Add at most 20 videos to a project.").default([]),
    materials: z.array(projectMaterialSchema).max(30, "Add at most 30 project materials.").default([]),
  })
  .refine((v) => !v.startDate || !v.endDate || v.endDate >= v.startDate, {
    path: ["endDate"], message: "The end date is before the start date.",
  });
export type ProjectInput = z.input<typeof projectSchema>;

export const teamMemberSchema = z.object({
  name: requiredText("Name", 160),
  slug: slugField,
  designation: requiredText("Designation", 160),
  category: z.enum(TeamCategory),
  biography: optionalText(10_000),
  academicInterests: optionalText(2000),
  researchInterests: optionalText(2000),
  qualifications: optionalText(4000),
  affiliation: optionalText(300),
  email: optionalEmail,
  linkedinUrl: optionalUrl,
  scholarUrl: optionalUrl,
  orcidUrl: optionalUrl,
  websiteUrl: optionalUrl,
  profileLinks,
  photoId: mediaId,
  displayOrder: order,
});
export type TeamMemberInput = z.input<typeof teamMemberSchema>;

export const announcementSchema = z.object({
  title: requiredText("Title", 200),
  slug: slugField,
  excerpt: optionalText(400),
  content: z.string().trim().max(100_000),
  category: requiredText("Category", 60),
  authorName: requiredText("Author", 120),
  publishedAt: optionalDate,
  coverId: mediaId,
  featured: z.boolean(),
  published: z.boolean(),
}).refine((v) => !v.published || v.content.replace(/<[^>]*>/g, "").trim().length > 0, {
  path: ["content"], message: "Write some content before publishing.",
});
export type AnnouncementInput = z.input<typeof announcementSchema>;

export const contactSchema = z.object({
  name: requiredText("Your name", 120),
  email: z.string().trim().max(200).pipe(z.email("Enter a valid email address.")),
  subject: requiredText("A subject", 200),
  message: z.string().trim().min(10, "Write at least 10 characters.").max(5000, "Keep this under 5,000 characters."),
  /** Honeypot: hidden from people, filled in by bots. */
  website: z.string().max(500).optional(),
  /** When the form was shown, to catch instant submissions. */
  startedAt: z.number(),
});
export type ContactInput = z.input<typeof contactSchema>;
