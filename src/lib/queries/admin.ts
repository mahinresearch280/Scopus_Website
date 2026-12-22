import "server-only";
import { ProjectStatus } from "@/generated/prisma/enums";
import { toDateInput } from "../format";
import { prisma } from "../prisma";
import type { PublicationInput } from "../validations/publication";

const CONTENT_ENTITIES = ["Publication", "Research area", "Project", "Team member", "Announcement"];

export async function getOverview(allActivity: boolean) {
  const [statuses, years, areas, projectStatuses, members, unread, recent, activity, areaCount] = await Promise.all([
    prisma.publication.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.publication.groupBy({ by: ["publicationYear"], _count: { _all: true }, orderBy: { publicationYear: "desc" }, take: 12 }),
    prisma.researchArea.findMany({ select: { name: true, _count: { select: { publications: true } } } }),
    prisma.project.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.teamMember.count(),
    prisma.contactMessage.count({ where: { isRead: false, archivedAt: null } }),
    prisma.publication.findMany({ orderBy: { createdAt: "desc" }, take: 6, select: { id: true, title: true, status: true, createdAt: true } }),
    prisma.activityLog.findMany({ where: allActivity ? {} : { entityType: { in: CONTENT_ENTITIES } }, orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.researchArea.count(),
  ]);
  const of = (s: string) => statuses.find((x) => x.status === s)?._count._all ?? 0;
  const byStatus = Object.values(ProjectStatus).map((status) => ({ status, count: projectStatuses.find((x) => x.status === status)?._count._all ?? 0 }));
  return {
    publications: { total: statuses.reduce((n, s) => n + s._count._all, 0), published: of("PUBLISHED"), draft: of("DRAFT") },
    projects: { total: byStatus.reduce((n, s) => n + s.count, 0), ongoing: byStatus.find((s) => s.status === "ONGOING")?.count ?? 0, byStatus },
    members, unread, areas: areaCount, recent, activity,
    byYear: years.map((y) => ({ name: String(y.publicationYear), value: y._count._all })).reverse(),
    byArea: areas.map((a) => ({ name: a.name, value: a._count.publications })).filter((a) => a.value > 0).sort((a, b) => b.value - a.value).slice(0, 8),
  };
}

const file = { select: { id: true, originalName: true, size: true } } as const;

/** Everything the publication form's pickers need. */
export async function getPublicationFormOptions() {
  const [areas, members, authors] = await Promise.all([
    prisma.researchArea.findMany({ orderBy: [{ displayOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, slug: true, published: true } }),
    prisma.teamMember.findMany({ orderBy: [{ displayOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, affiliation: true } }),
    prisma.author.findMany({
      where: { teamMemberId: null }, orderBy: { name: "asc" },
      select: { id: true, name: true, publications: { orderBy: { publication: { createdAt: "desc" } }, take: 1, select: { affiliation: true } } },
    }),
  ]);
  return { areas, members, coauthors: authors.map((a) => ({ id: a.id, name: a.name, affiliation: a.publications[0]?.affiliation ?? null })) };
}

export async function getPublicationForEdit(id: string) {
  const p = await prisma.publication.findUnique({
    where: { id },
    include: {
      pdf: file, cover: file, areas: { select: { id: true } }, keywords: { orderBy: { name: "asc" }, select: { name: true } },
      authors: { orderBy: { position: "asc" }, select: { affiliation: true, author: { select: { id: true, name: true, teamMemberId: true } } } },
    },
  });
  if (!p) return null;
  const s = (v: string | null) => v ?? "";
  const values: PublicationInput = {
    title: p.title, slug: p.slug, abstract: p.abstract, description: s(p.description), type: p.type, status: p.status, featured: p.featured,
    journalName: s(p.journalName), conferenceName: s(p.conferenceName), publisher: s(p.publisher), publicationYear: p.publicationYear,
    publicationDate: toDateInput(p.publicationDate), volume: s(p.volume), issue: s(p.issue), pages: s(p.pages), doi: s(p.doi), isbn: s(p.isbn),
    methodology: s(p.methodology), findings: s(p.findings), references: s(p.references), externalUrl: s(p.externalUrl), codeUrl: s(p.codeUrl), datasetUrl: s(p.datasetUrl),
    metaTitle: s(p.metaTitle), metaDescription: s(p.metaDescription), publishedAt: toDateInput(p.publishedAt), pdfId: s(p.pdfId), coverId: s(p.coverId),
    areaIds: p.areas.map((a) => a.id), keywords: p.keywords.map((k) => k.name),
    authors: p.authors.map(({ affiliation, author: a }) => ({ teamMemberId: a.teamMemberId, authorId: a.teamMemberId ? null : a.id, name: a.name, affiliation: s(affiliation) })),
  };
  return { id: p.id, slug: p.slug, title: p.title, status: p.status, values, files: { pdf: p.pdf, cover: p.cover } };
}

export const blankPublication = (): PublicationInput => ({
  title: "", slug: "", abstract: "", description: "", type: "JOURNAL_ARTICLE", status: "DRAFT", featured: false, journalName: "", conferenceName: "", publisher: "",
  publicationYear: new Date().getFullYear(), publicationDate: "", volume: "", issue: "", pages: "", doi: "", isbn: "", methodology: "", findings: "", references: "",
  externalUrl: "", codeUrl: "", datasetUrl: "", metaTitle: "", metaDescription: "", publishedAt: "", pdfId: "", coverId: "", areaIds: [], keywords: [], authors: [],
});

export async function searchEverything(q: string) {
  const contains = { contains: q };
  const take = 8;
  const [publications, areas, projects, team, announcements, messages] = await Promise.all([
    prisma.publication.findMany({ where: { OR: [{ title: contains }, { doi: contains }, { authors: { some: { author: { name: contains } } } }, { keywords: { some: { name: contains } } }] }, take, orderBy: { updatedAt: "desc" }, select: { id: true, title: true } }),
    prisma.researchArea.findMany({ where: { OR: [{ name: contains }, { summary: contains }] }, take, select: { id: true, name: true } }),
    prisma.project.findMany({ where: { OR: [{ title: contains }, { summary: contains }] }, take, select: { id: true, title: true } }),
    prisma.teamMember.findMany({ where: { OR: [{ name: contains }, { designation: contains }] }, take, select: { id: true, name: true } }),
    prisma.announcement.findMany({ where: { OR: [{ title: contains }, { content: contains }] }, take, select: { id: true, title: true } }),
    prisma.contactMessage.findMany({ where: { OR: [{ subject: contains }, { name: contains }, { email: contains }, { message: contains }] }, take, orderBy: { createdAt: "desc" }, select: { id: true, subject: true, name: true } }),
  ]);
  const group = (label: string, path: string, rows: { id: string; label: string }[]) => ({ label, rows: rows.map((r) => ({ ...r, href: `/admin/${path}/${r.id}` })) });
  return [
    group("Publications", "publications", publications.map((x) => ({ id: x.id, label: x.title }))),
    group("Research areas", "research-areas", areas.map((x) => ({ id: x.id, label: x.name }))),
    group("Projects", "projects", projects.map((x) => ({ id: x.id, label: x.title }))),
    group("Team members", "team", team.map((x) => ({ id: x.id, label: x.name }))),
    group("Announcements", "announcements", announcements.map((x) => ({ id: x.id, label: x.title }))),
    group("Contact messages", "messages", messages.map((x) => ({ id: x.id, label: `${x.subject}, from ${x.name}` }))),
  ].filter((g) => g.rows.length);
}
