"use server";

import { z } from "zod";
import { PublicationStatus } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { ActionError, adminAction } from "@/lib/action";
import { logActivity } from "@/lib/activity";
import { refreshSite } from "@/lib/content-helpers";
import { PUBLICATION_STATUS_LABELS, todayISO } from "@/lib/format";
import { assertMedia, removeUnusedMedia, UploadError } from "@/lib/media";
import { prisma } from "@/lib/prisma";
import { sanitizeRichText } from "@/lib/sanitize";
import { uniqueSlug } from "@/lib/slug";
import { idSchema } from "@/lib/validations/common";
import { publicationSchema } from "@/lib/validations/publication";

type Parsed = z.output<typeof publicationSchema>;
type Tx = Prisma.TransactionClient;

const today = () => new Date(`${todayISO()}T00:00:00.000Z`);

async function resolveSlug(input: Parsed, id?: string) {
  const isTaken = async (slug: string) => {
    const other = await prisma.publication.findUnique({ where: { slug }, select: { id: true } });
    return Boolean(other && other.id !== id);
  };
  if (!input.slug) return uniqueSlug(input.title, isTaken);
  if (await isTaken(input.slug)) throw new ActionError("Another paper already uses this URL.", "slug");
  return input.slug;
}

async function checkReferences(input: Parsed, id?: string) {
  if (input.doi) {
    const other = await prisma.publication.findUnique({ where: { doi: input.doi }, select: { id: true, title: true } });
    if (other && other.id !== id) throw new ActionError(`This DOI is already used by “${other.title}”.`, "doi");
  }
  try {
    await assertMedia(input.pdfId, "PDF");
  } catch (e) {
    throw new ActionError(e instanceof UploadError ? e.message : "Upload the PDF again.", "pdfId");
  }
  try {
    await assertMedia(input.coverId, "IMAGE");
  } catch (e) {
    throw new ActionError(e instanceof UploadError ? e.message : "Upload the image again.", "coverId");
  }
}

/** Turn form rows into Author records, reusing people who already exist. */
async function writeAuthors(tx: Tx, publicationId: string, authors: Parsed["authors"]) {
  await tx.publicationAuthor.deleteMany({ where: { publicationId } });
  const used = new Set<string>();
  for (const [position, row] of authors.entries()) {
    let authorId: string;
    if (row.teamMemberId) {
      const member = await tx.teamMember.findUnique({ where: { id: row.teamMemberId }, select: { name: true } });
      if (!member) throw new ActionError("This team member no longer exists.", `authors.${position}.name`);
      const author = await tx.author.upsert({
        where: { teamMemberId: row.teamMemberId },
        create: { teamMemberId: row.teamMemberId, name: member.name },
        update: {},
      });
      authorId = author.id;
    } else if (row.authorId) {
      const author = await tx.author.findUnique({ where: { id: row.authorId } });
      if (!author) throw new ActionError("This author no longer exists.", `authors.${position}.name`);
      if (!author.teamMemberId && author.name !== row.name) await tx.author.update({ where: { id: author.id }, data: { name: row.name } });
      authorId = author.id;
    } else {
      // The same typed name means the same co-author, so their papers stay together.
      const known = await tx.author.findFirst({ where: { name: row.name, teamMemberId: null }, select: { id: true } });
      authorId = known?.id ?? (await tx.author.create({ data: { name: row.name } })).id;
    }
    if (used.has(authorId)) throw new ActionError("This author is already listed.", `authors.${position}.name`);
    used.add(authorId);
    await tx.publicationAuthor.create({ data: { publicationId, authorId, position, affiliation: row.affiliation } });
  }
}

/** Remove people and keywords that no paper uses any more. */
async function tidy(tx: Tx) {
  await tx.author.deleteMany({ where: { teamMemberId: null, publications: { none: {} } } });
  await tx.keyword.deleteMany({ where: { publications: { none: {} } } });
}

function toData(input: Parsed, slug: string) {
  const { authors: _authors, areaIds: _areas, keywords: _keywords, publishedAt, ...rest } = input;
  void _authors; void _areas; void _keywords;
  return {
    ...rest,
    slug,
    description: sanitizeRichText(input.description),
    methodology: sanitizeRichText(input.methodology),
    findings: sanitizeRichText(input.findings),
    publishedAt: publishedAt ?? (input.status === "PUBLISHED" ? today() : null),
  };
}

const keywordRows = (keywords: string[]) => {
  const unique = new Map(keywords.map((k) => [k.toLowerCase(), k]));
  return [...unique.values()].map((name) => ({ where: { name }, create: { name } }));
};

export const createPublication = adminAction("content:manage", publicationSchema, async (input, admin) => {
  await checkReferences(input);
  const slug = await resolveSlug(input);
  const created = await prisma.$transaction(async (tx) => {
    const p = await tx.publication.create({
      data: {
        ...toData(input, slug),
        areas: { connect: input.areaIds.map((id) => ({ id })) },
        keywords: { connectOrCreate: keywordRows(input.keywords) },
      },
    });
    await writeAuthors(tx, p.id, input.authors);
    await logActivity(admin, input.status === "PUBLISHED" ? "created and published" : "created", "Publication", { id: p.id, label: p.title }, tx);
    return p;
  });
  refreshSite();
  return { id: created.id, slug: created.slug, status: created.status };
});

export const updatePublication = adminAction("content:manage", z.object({ id: idSchema.shape.id, values: publicationSchema }), async ({ id, values }, admin) => {
  const before = await prisma.publication.findUniqueOrThrow({ where: { id }, select: { pdfId: true, coverId: true, status: true } });
  await checkReferences(values, id);
  const slug = await resolveSlug(values, id);
  const updated = await prisma.$transaction(async (tx) => {
    const p = await tx.publication.update({
      where: { id },
      data: {
        ...toData(values, slug),
        areas: { set: values.areaIds.map((areaId) => ({ id: areaId })) },
        keywords: { set: [], connectOrCreate: keywordRows(values.keywords) },
      },
    });
    await writeAuthors(tx, id, values.authors);
    await tidy(tx);
    const verb = before.status !== p.status ? `moved to ${PUBLICATION_STATUS_LABELS[p.status].toLowerCase()}` : "updated";
    await logActivity(admin, verb, "Publication", { id, label: p.title }, tx);
    return p;
  });
  await removeUnusedMedia([before.pdfId, before.coverId].filter((m) => m !== updated.pdfId && m !== updated.coverId));
  refreshSite();
  return { id, slug: updated.slug, status: updated.status };
});

export const setPublicationStatus = adminAction(
  "content:manage",
  z.object({ id: idSchema.shape.id, status: z.enum(PublicationStatus) }),
  async ({ id, status }, admin) => {
    const p = await prisma.publication.findUniqueOrThrow({
      where: { id },
      select: { title: true, abstract: true, publishedAt: true, _count: { select: { authors: true } } },
    });
    if (status === "PUBLISHED" && (!p.abstract || !p._count.authors)) {
      throw new ActionError("Add an abstract and at least one author before publishing.");
    }
    await prisma.$transaction(async (tx) => {
      await tx.publication.update({
        where: { id },
        data: { status, publishedAt: status === "PUBLISHED" ? (p.publishedAt ?? today()) : p.publishedAt },
      });
      await logActivity(admin, { PUBLISHED: "published", DRAFT: "unpublished", ARCHIVED: "archived" }[status], "Publication", { id, label: p.title }, tx);
    });
    refreshSite();
  },
);

export const setPublicationFeatured = adminAction(
  "content:manage",
  z.object({ id: idSchema.shape.id, featured: z.boolean() }),
  async ({ id, featured }, admin) => {
    const p = await prisma.publication.update({ where: { id }, data: { featured } });
    await logActivity(admin, featured ? "featured" : "stopped featuring", "Publication", { id, label: p.title });
    refreshSite();
  },
);

export const deletePublication = adminAction("content:manage", idSchema, async ({ id }, admin) => {
  const removed = await prisma.$transaction(async (tx) => {
    const p = await tx.publication.delete({ where: { id } });
    await tidy(tx);
    await logActivity(admin, "deleted", "Publication", { id, label: p.title }, tx);
    return p;
  });
  await removeUnusedMedia([removed.pdfId, removed.coverId]);
  refreshSite();
});
