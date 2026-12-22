import { z } from "zod";
import { PublicationStatus, PublicationType } from "@/generated/prisma/enums";
import { mediaId, optionalDate, optionalText, optionalUrl, requiredText, richText, slugField } from "./common";

const currentYear = () => new Date().getFullYear();

export const authorSchema = z.object({
  /** Exactly one of teamMemberId, authorId or name identifies the person. */
  teamMemberId: z.string().max(40).nullish().transform((v) => v || null),
  authorId: z.string().max(40).nullish().transform((v) => v || null),
  name: z.string().trim().min(1, "Enter the author's name.").max(160),
  affiliation: optionalText(300),
});

export const publicationSchema = z
  .object({
    title: requiredText("Title", 400),
    slug: slugField,
    abstract: z.string().trim().max(10_000, "Keep this under 10,000 characters."),
    description: richText,
    authors: z.array(authorSchema).max(100),
    type: z.enum(PublicationType),
    journalName: optionalText(300),
    conferenceName: optionalText(300),
    publisher: optionalText(200),
    publicationYear: z.coerce.number("Enter a year.").int("Enter a year.").min(1900, "Enter a year after 1900.")
      .refine((y) => y <= currentYear() + 2, "This year is too far in the future."),
    publicationDate: optionalDate,
    volume: optionalText(40),
    issue: optionalText(40),
    pages: optionalText(60),
    doi: z.string().trim().max(250).nullish()
      .transform((v) => (v ? v.replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)/i, "").trim().toLowerCase() || null : null))
      .refine((v) => v === null || /^10\.\d{4,9}\/\S+$/.test(v), "A DOI looks like 10.1234/example."),
    isbn: z.string().trim().max(30).nullish().transform((v) => v || null)
      .refine((v) => v === null || /^(97[89])?\d{9}[\dX]$/i.test(v.replace(/[\s-]/g, "")), "Enter a 10 or 13 digit ISBN."),
    areaIds: z.array(z.string().max(40)).max(30),
    keywords: z.array(z.string().trim().min(1).max(60)).max(30, "Use at most 30 keywords."),
    methodology: richText,
    findings: richText,
    references: optionalText(60_000),
    pdfId: mediaId,
    coverId: mediaId,
    externalUrl: optionalUrl,
    codeUrl: optionalUrl,
    datasetUrl: optionalUrl,
    metaTitle: optionalText(120),
    metaDescription: optionalText(320),
    status: z.enum(PublicationStatus),
    featured: z.boolean(),
    publishedAt: optionalDate,
  })
  .superRefine((v, ctx) => {
    // Drafts may be incomplete; a public paper may not.
    if (v.status === "PUBLISHED") {
      if (!v.abstract) ctx.addIssue({ code: "custom", path: ["abstract"], message: "Add an abstract before publishing." });
      if (!v.authors.length) ctx.addIssue({ code: "custom", path: ["authors"], message: "Add at least one author before publishing." });
    }
    if (v.publicationDate && v.publicationDate.getUTCFullYear() !== v.publicationYear) {
      ctx.addIssue({ code: "custom", path: ["publicationDate"], message: "This date is not in the publication year above." });
    }
    const seen = new Set<string>();
    v.authors.forEach((a, i) => {
      const key = a.teamMemberId ?? a.authorId ?? a.name.toLowerCase();
      if (seen.has(key)) ctx.addIssue({ code: "custom", path: ["authors", i, "name"], message: "This author is already listed." });
      seen.add(key);
    });
  });

export type PublicationInput = z.input<typeof publicationSchema>;
