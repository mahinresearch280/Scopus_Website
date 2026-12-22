import { z } from "zod";
import { AuthorshipPositionStatus, RecruitmentStatus } from "@/generated/prisma/enums";
import { optionalAoeDate, optionalDate, optionalDhakaDateTime, optionalText, order, requiredText, slugField } from "./common";

const optionalHours = z.preprocess(
  (value) => value === "" || value === null || value === undefined ? null : value,
  z.coerce.number().int().min(1).max(168).nullish(),
);

export const recruitmentProjectSchema = z.object({
  title: requiredText("Title", 200),
  slug: slugField,
  researchAreaId: z.string().min(1).max(40),
  highlightTasks: optionalText(5000),
  novelty: optionalText(10_000),
  methodology: optionalText(10_000),
  datasetPlan: optionalText(10_000),
  results: optionalText(10_000),
  problemSummary: optionalText(10_000),
  objectives: optionalText(10_000),
  expectedContribution: optionalText(10_000),
  requiredSkills: optionalText(5000),
  weeklyHours: optionalHours,
  internalDeadlineAt: optionalDhakaDateTime,
  recruitmentClosesAt: optionalDhakaDateTime,
  status: z.enum(RecruitmentStatus),
  targetConferenceId: z.string().max(40).nullish().transform((value) => value || null),
  displayOrder: order,
  published: z.boolean(),
});
export type RecruitmentProjectInput = z.input<typeof recruitmentProjectSchema>;

export const authorPositionSchema = z.object({
  recruitmentProjectId: z.string().min(1).max(40),
  number: z.coerce.number().int().min(1).max(999),
  displayName: optionalText(160),
  displayRole: optionalText(160),
  responsibility: optionalText(2000),
  listedConsent: z.boolean(),
  status: z.enum([AuthorshipPositionStatus.OPEN, AuthorshipPositionStatus.UNDER_REVIEW]),
});
export type AuthorPositionInput = z.input<typeof authorPositionSchema>;

export const conferenceSchema = z.object({
  name: requiredText("Conference name", 200),
  slug: slugField,
  trackName: optionalText(160),
  rank: z.enum(["A_STAR", "A"]),
  officialUrl: z.string().trim().max(500).url("Enter the official call URL.")
    .refine((value) => /^https?:\/\//i.test(value), "Use an http or https URL."),
  location: optionalText(200),
  conferenceStartDate: optionalText(80),
  conferenceEndDate: optionalText(80),
  enrollmentDeadlineAt: optionalAoeDate,
  abstractDeadlineAt: optionalAoeDate,
  paperDeadlineAt: optionalAoeDate,
  commitDeadlineAt: optionalAoeDate,
  notificationAt: optionalAoeDate,
  pageLimit: optionalText(300),
  fee: optionalText(300),
  reviewType: optionalText(300),
  criteria: optionalText(5000),
  submissionNotes: optionalText(5000),
  lastVerifiedAt: optionalDate,
  areaIds: z.array(z.string().max(40)).max(20).transform((ids) => [...new Set(ids)]),
  published: z.boolean(),
});
export type ConferenceInput = z.input<typeof conferenceSchema>;
