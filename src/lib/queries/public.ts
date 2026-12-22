import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import type { Prisma } from "@/generated/prisma/client";
import { PublicationType } from "@/generated/prisma/enums";
import { prisma } from "../prisma";
import { enumValue } from "../utils";

const SITE_CONTENT_CACHE = { revalidate: 300, tags: ["site-content"] };
const COLLABORATION_CACHE = { revalidate: 60, tags: ["site-content"] };

function restoreNullableDate(value: unknown): Date | null {
  if (value == null) return null;
  if (value instanceof Date) return value;
  if (typeof value === "string") return new Date(value);
  throw new TypeError("Cached date has an unexpected value.");
}

function restoreDate(value: unknown): Date {
  const date = restoreNullableDate(value);
  if (!date) throw new TypeError("Cached required date is missing.");
  return date;
}

/**
 * The visibility rules for the public website. Every public query must spread one of these,
 * so drafts and archived items cannot leak through a related list.
 */
export const VISIBLE = {
  publication: { status: "PUBLISHED" },
  area: { published: true },
  project: { published: true },
  announcement: { published: true },
  conference: { published: true },
} as const;

export const publicationCardSelect = {
  id: true, slug: true, title: true, abstract: true, type: true, featured: true,
  journalName: true, conferenceName: true, publisher: true,
  publicationYear: true, publicationDate: true, doi: true, coverId: true, pdfId: true,
  authors: { orderBy: { position: "asc" }, select: { author: { select: { id: true, name: true } } } },
  areas: { where: VISIBLE.area, orderBy: { displayOrder: "asc" }, select: { id: true, name: true, slug: true } },
} satisfies Prisma.PublicationSelect;
export type PublicationCardData = Prisma.PublicationGetPayload<{ select: typeof publicationCardSelect }>;

const newestFirst: Prisma.PublicationOrderByWithRelationInput[] = [
  { publicationYear: "desc" }, { publicationDate: { sort: "desc", nulls: "last" } }, { createdAt: "desc" },
];
const oldestFirst: Prisma.PublicationOrderByWithRelationInput[] = [
  { publicationYear: "asc" }, { publicationDate: { sort: "asc", nulls: "last" } }, { createdAt: "asc" },
];

export const getSiteStats = unstable_cache(async () => {
  const [publications, projects, areas, members] = await prisma.$transaction([
    prisma.publication.count({ where: VISIBLE.publication }),
    prisma.project.count({ where: VISIBLE.project }),
    prisma.researchArea.count({ where: VISIBLE.area }),
    prisma.teamMember.count(),
  ]);
  return { publications, projects, areas, members };
}, ["site-stats"], SITE_CONTENT_CACHE);

export const getPublicAreaCards = unstable_cache(() =>
  prisma.researchArea.findMany({
    where: VISIBLE.area,
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    select: { id: true, slug: true, name: true, summary: true, icon: true },
  }), ["public-area-cards"], SITE_CONTENT_CACHE);

export const getFooterResearchAreas = unstable_cache(() =>
  prisma.researchArea.findMany({
    where: VISIBLE.area,
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    select: { slug: true, name: true },
  }), ["footer-research-areas"], SITE_CONTENT_CACHE);

const getCachedFeaturedPublications = unstable_cache((count: number) => prisma.publication.findMany({
    where: VISIBLE.publication,
    orderBy: [{ featured: "desc" }, ...newestFirst],
    take: count,
    select: publicationCardSelect,
  }), ["featured-publications"], SITE_CONTENT_CACHE);

export const getFeaturedPublications = async (take = 3) =>
  (await getCachedFeaturedPublications(take)).map((publication) => ({
    ...publication,
    publicationDate: restoreNullableDate(publication.publicationDate),
  }));

export const PUBLICATIONS_PER_PAGE = 10;

export interface PublicationFilters {
  q: string;
  in: "all" | "title" | "author" | "keyword";
  area: string;
  year: number | null;
  type: PublicationType | null;
  sort: "newest" | "oldest";
  page: number;
}

type SearchParams = Record<string, string | string[] | undefined>;
export const param = (sp: SearchParams, key: string) => {
  const v = sp[key];
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
};
export const pageParam = (sp: SearchParams) => Math.min(Math.max(1, Math.trunc(Number(param(sp, "page"))) || 1), 100_000);

export function parsePublicationFilters(sp: SearchParams): PublicationFilters {
  const scope = param(sp, "in");
  const year = Number(param(sp, "year"));
  const type = param(sp, "type");
  return {
    q: param(sp, "q").slice(0, 200),
    in: scope === "title" || scope === "author" || scope === "keyword" ? scope : "all",
    area: param(sp, "area").slice(0, 100),
    year: Number.isInteger(year) && year > 0 ? year : null,
    type: enumValue(PublicationType, type) ?? null,
    sort: param(sp, "sort") === "oldest" ? "oldest" : "newest",
    page: pageParam(sp),
  };
}

/** Every word must match, so "vision amil" finds a paper by Amil about vision. */
export function publicationSearchWhere(q: string, scope: PublicationFilters["in"]): Prisma.PublicationWhereInput {
  const words = q.split(/\s+/).filter(Boolean).slice(0, 8);
  if (!words.length) return {};
  return {
    AND: words.map((word) => {
      const title = { title: { contains: word } };
      const author = { authors: { some: { author: { name: { contains: word } } } } };
      const keyword = { keywords: { some: { name: { contains: word } } } };
      if (scope === "title") return title;
      if (scope === "author") return author;
      if (scope === "keyword") return keyword;
      return { OR: [title, author, keyword, { abstract: { contains: word } }, { doi: { contains: word } }] };
    }),
  };
}

export async function searchPublications(f: PublicationFilters) {
  const where: Prisma.PublicationWhereInput = {
    ...VISIBLE.publication,
    ...(f.area ? { areas: { some: { slug: f.area, ...VISIBLE.area } } } : {}),
    ...(f.year ? { publicationYear: f.year } : {}),
    ...(f.type ? { type: f.type } : {}),
    ...publicationSearchWhere(f.q, f.in),
  };
  const [total, items] = await prisma.$transaction([
    prisma.publication.count({ where }),
    prisma.publication.findMany({
      where,
      orderBy: f.sort === "oldest" ? oldestFirst : newestFirst,
      skip: (f.page - 1) * PUBLICATIONS_PER_PAGE,
      take: PUBLICATIONS_PER_PAGE,
      select: publicationCardSelect,
    }),
  ]);
  return { items, total, pages: Math.max(1, Math.ceil(total / PUBLICATIONS_PER_PAGE)) };
}

export async function getPublicationFilterOptions() {
  const [areas, years, types] = await Promise.all([
    prisma.researchArea.findMany({ where: VISIBLE.area, orderBy: { displayOrder: "asc" }, select: { slug: true, name: true } }),
    prisma.publication.findMany({ where: VISIBLE.publication, distinct: ["publicationYear"], orderBy: { publicationYear: "desc" }, select: { publicationYear: true } }),
    prisma.publication.findMany({ where: VISIBLE.publication, distinct: ["type"], select: { type: true } }),
  ]);
  return { areas, years: years.map((y) => y.publicationYear), types: types.map((t) => t.type) };
}

export const publicationDetailInclude = {
  authors: {
    orderBy: { position: "asc" },
    select: { affiliation: true, author: { select: { id: true, name: true, teamMember: { select: { slug: true } } } } },
  },
  areas: { where: VISIBLE.area, orderBy: { displayOrder: "asc" }, select: { id: true, name: true, slug: true } },
  keywords: { orderBy: { name: "asc" }, select: { name: true } },
  projects: { where: VISIBLE.project, select: { slug: true, title: true } },
  pdf: { select: { id: true, size: true } },
} satisfies Prisma.PublicationInclude;
export type PublicationDetailData = Prisma.PublicationGetPayload<{ include: typeof publicationDetailInclude }>;

export const getPublicPublication = cache((slug: string) =>
  prisma.publication.findFirst({ where: { slug, ...VISIBLE.publication }, include: publicationDetailInclude }));

/** Papers sharing an area or keyword, most overlap first. */
export async function getRelatedPublications(p: PublicationDetailData, take = 3) {
  const areaIds = p.areas.map((a) => a.id);
  const keywords = p.keywords.map((k) => k.name);
  if (!areaIds.length && !keywords.length) return [];
  const candidates = await prisma.publication.findMany({
    where: {
      ...VISIBLE.publication,
      id: { not: p.id },
      OR: [{ areas: { some: { id: { in: areaIds } } } }, { keywords: { some: { name: { in: keywords } } } }],
    },
    orderBy: newestFirst,
    take: 30,
    select: { ...publicationCardSelect, keywords: { select: { name: true } } },
  });
  const score = (c: (typeof candidates)[number]) =>
    c.areas.filter((a) => areaIds.includes(a.id)).length + 2 * c.keywords.filter((k) => keywords.includes(k.name)).length;
  return candidates.sort((a, b) => score(b) - score(a)).slice(0, take);
}

export const getResearchAreas = (q = "") =>
  prisma.researchArea.findMany({
    where: { ...VISIBLE.area, ...(q ? { OR: [{ name: { contains: q } }, { summary: { contains: q } }] } : {}) },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { publications: { where: VISIBLE.publication }, projects: { where: VISIBLE.project } } } },
  });

const publicVideoSelect = {
  id: true,
  title: true,
  description: true,
  externalUrl: true,
  videoFileId: true,
  thumbnailId: true,
  displayOrder: true,
} satisfies Prisma.ResearchVideoSelect;

const getCachedPublicArea = unstable_cache((slug: string) =>
  prisma.researchArea.findFirst({
    where: { slug, ...VISIBLE.area },
    include: {
      publications: { where: VISIBLE.publication, orderBy: newestFirst, take: 6, select: publicationCardSelect },
      projects: {
        where: VISIBLE.project,
        orderBy: { startDate: "desc" },
        select: {
          slug: true, title: true, summary: true, status: true,
          researchVideos: { where: { published: true }, orderBy: { displayOrder: "asc" }, select: publicVideoSelect },
        },
      },
      researchVideos: { where: { published: true }, orderBy: { displayOrder: "asc" }, select: publicVideoSelect },
      _count: { select: { publications: { where: VISIBLE.publication } } },
    },
  }), ["public-area"], SITE_CONTENT_CACHE);

export const getPublicArea = async (slug: string) => {
  const area = await getCachedPublicArea(slug);
  return area ? {
    ...area,
    createdAt: restoreDate(area.createdAt),
    publications: area.publications.map((publication) => ({
      ...publication,
      publicationDate: restoreNullableDate(publication.publicationDate),
    })),
  } : null;
};

const getCachedCollaborationAreas = unstable_cache(async () => {
  const now = new Date();
  const areas = await prisma.researchArea.findMany({
    where: VISIBLE.area,
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      summary: true,
      icon: true,
      recruitmentProjects: {
        where: {
          published: true,
          status: "RECRUITING",
          OR: [{ recruitmentClosesAt: null }, { recruitmentClosesAt: { gt: now } }],
        },
        select: { positions: { where: { status: "OPEN" }, select: { id: true } } },
      },
    },
  });
  return areas.map(({ recruitmentProjects, ...area }) => ({
    ...area,
    openPositions: recruitmentProjects.reduce((count, project) => count + project.positions.length, 0),
  }));
}, ["collaboration-areas"], COLLABORATION_CACHE);

export const getCollaborationAreas = () => getCachedCollaborationAreas();

const getCachedPublicCollaborationArea = unstable_cache((slug: string) =>
  prisma.researchArea.findFirst({
    where: { slug, ...VISIBLE.area },
    select: {
      slug: true,
      name: true,
      summary: true,
      recruitmentProjects: {
        where: { published: true },
        orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
        take: 2,
        select: {
          slug: true,
          title: true,
          highlightTasks: true,
          requiredSkills: true,
          status: true,
          recruitmentClosesAt: true,
          positions: { where: { status: "OPEN" }, select: { id: true } },
        },
      },
    },
  }), ["public-collaboration-area"], COLLABORATION_CACHE);

export const getPublicCollaborationArea = async (slug: string) => {
  const area = await getCachedPublicCollaborationArea(slug);
  if (!area) return null;
  return {
    ...area,
    recruitmentProjects: area.recruitmentProjects.map((project) => ({
      ...project,
      recruitmentClosesAt: restoreNullableDate(project.recruitmentClosesAt),
    })),
  };
};

const getCachedPublicCollaborationProject = unstable_cache(async (areaSlug: string, projectSlug: string) => {
  const project = await prisma.recruitmentProject.findFirst({
    where: {
      slug: projectSlug,
      published: true,
      researchArea: { is: { slug: areaSlug, ...VISIBLE.area } },
    },
    select: {
      id: true,
      slug: true,
      title: true,
      highlightTasks: true,
      requiredSkills: true,
      weeklyHours: true,
      internalDeadlineAt: true,
      recruitmentClosesAt: true,
      status: true,
      targetConferenceId: true,
      researchArea: { select: { name: true, slug: true } },
      positions: {
        orderBy: { number: "asc" },
        select: {
          id: true,
          number: true,
          displayName: true,
          displayRole: true,
          responsibility: true,
          listedConsent: true,
          status: true,
        },
      },
    },
  });
  if (!project) return null;
  const targetConference = project.targetConferenceId
    ? await prisma.conference.findFirst({
        where: { id: project.targetConferenceId, published: true },
        select: { name: true, slug: true, abstractDeadlineAt: true },
      })
    : null;
  return { ...project, targetConference };
}, ["public-collaboration-project"], COLLABORATION_CACHE);

export const getPublicCollaborationProject = async (areaSlug: string, projectSlug: string) => {
  const project = await getCachedPublicCollaborationProject(areaSlug, projectSlug);
  if (!project) return null;
  return {
    ...project,
    internalDeadlineAt: restoreNullableDate(project.internalDeadlineAt),
    recruitmentClosesAt: restoreNullableDate(project.recruitmentClosesAt),
    targetConference: project.targetConference
      ? { ...project.targetConference, abstractDeadlineAt: restoreNullableDate(project.targetConference.abstractDeadlineAt) }
      : null,
  };
};

const getCachedPublicConferences = unstable_cache(async (area: string, rank: "A_STAR" | "A" | "") => {
  const conferences = await prisma.conference.findMany({
    where: {
      ...VISIBLE.conference,
      ...(rank ? { rank } : {}),
      ...(area ? { areas: { some: { area: { is: { slug: area, ...VISIBLE.area } } } } } : {}),
    },
    orderBy: [{ paperDeadlineAt: "asc" }, { name: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      trackName: true,
      rank: true,
      officialUrl: true,
      location: true,
      conferenceStartDate: true,
      conferenceEndDate: true,
      enrollmentDeadlineAt: true,
      abstractDeadlineAt: true,
      paperDeadlineAt: true,
      commitDeadlineAt: true,
      notificationAt: true,
      pageLimit: true,
      fee: true,
      reviewType: true,
      criteria: true,
      submissionNotes: true,
      lastVerifiedAt: true,
      areas: {
        where: { area: { is: VISIBLE.area } },
        select: { area: { select: { name: true, slug: true } } },
      },
    },
  });
  return conferences;
}, ["public-conferences"], SITE_CONTENT_CACHE);

export async function getPublicConferences(filters: { area: string; rank: "A_STAR" | "A" | ""; status: "open" | "closed" | "" }) {
  const conferences = (await getCachedPublicConferences(filters.area, filters.rank)).map((conference) => ({
    ...conference,
    conferenceStartDate: restoreNullableDate(conference.conferenceStartDate),
    conferenceEndDate: restoreNullableDate(conference.conferenceEndDate),
    enrollmentDeadlineAt: restoreNullableDate(conference.enrollmentDeadlineAt),
    abstractDeadlineAt: restoreNullableDate(conference.abstractDeadlineAt),
    paperDeadlineAt: restoreNullableDate(conference.paperDeadlineAt),
    commitDeadlineAt: restoreNullableDate(conference.commitDeadlineAt),
    notificationAt: restoreNullableDate(conference.notificationAt),
    lastVerifiedAt: restoreNullableDate(conference.lastVerifiedAt),
  }));
  const now = new Date();
  return conferences.filter((conference) => {
    if (!filters.status) return true;
    const deadline = conference.paperDeadlineAt ?? conference.abstractDeadlineAt;
    if (!deadline) return false;
    return filters.status === "open" ? deadline > now : deadline <= now;
  });
}

export const getPublicConferenceAreas = unstable_cache(() =>
  prisma.researchArea.findMany({
    where: VISIBLE.area,
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    select: { name: true, slug: true },
  }), ["public-conference-areas"], SITE_CONTENT_CACHE);

/** Nodes and links for the homepage map: an edge means two areas share published papers. */
const getCachedResearchMap = unstable_cache(async () => {
  const areas = await prisma.researchArea.findMany({
    where: VISIBLE.area,
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    take: 12,
    select: { id: true, slug: true, name: true, publications: { where: VISIBLE.publication, select: { id: true } } },
  });
  const links: { a: number; b: number; shared: number }[] = [];
  areas.forEach((x, a) => {
    const papers = new Set(x.publications.map((p) => p.id));
    for (let b = a + 1; b < areas.length; b++) {
      const shared = areas[b].publications.filter((p) => papers.has(p.id)).length;
      if (shared) links.push({ a, b, shared });
    }
  });
  return { nodes: areas.map((x) => ({ slug: x.slug, name: x.name, papers: x.publications.length })), links };
}, ["research-map"], SITE_CONTENT_CACHE);

export const getResearchMap = () => getCachedResearchMap();
export type ResearchMapData = Awaited<ReturnType<typeof getResearchMap>>;

const projectCardSelect = {
  id: true, slug: true, title: true, summary: true, status: true, startDate: true, endDate: true, coverId: true,
  researchArea: { select: { name: true, slug: true, published: true } },
  members: { orderBy: { position: "asc" }, select: { teamMember: { select: { name: true, slug: true } } } },
} satisfies Prisma.ProjectSelect;
export type ProjectCardData = Prisma.ProjectGetPayload<{ select: typeof projectCardSelect }>;

const getCachedProjects = unstable_cache((status: "PLANNED" | "ONGOING" | "COMPLETED" | "") =>
  prisma.project.findMany({
    where: { ...VISIBLE.project, ...(status ? { status } : {}) },
    orderBy: [{ startDate: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
    select: projectCardSelect,
  }), ["projects"], SITE_CONTENT_CACHE);

export const getProjects = async (status?: "PLANNED" | "ONGOING" | "COMPLETED") =>
  (await getCachedProjects(status ?? "")).map((project) => ({
    ...project,
    startDate: restoreNullableDate(project.startDate),
    endDate: restoreNullableDate(project.endDate),
  }));

export const getPublicProject = cache((slug: string) =>
  prisma.project.findFirst({
    where: { slug, ...VISIBLE.project },
    include: {
      researchArea: { select: { name: true, slug: true, published: true } },
      members: { orderBy: { position: "asc" }, include: { teamMember: true } },
      publications: { where: VISIBLE.publication, orderBy: newestFirst, select: publicationCardSelect },
      researchVideos: { where: { published: true }, orderBy: { displayOrder: "asc" }, select: publicVideoSelect },
      materials: {
        orderBy: { displayOrder: "asc" },
        select: { id: true, title: true, description: true, fileId: true, file: { select: { kind: true } } },
      },
    },
  }));

const getCachedTeam = unstable_cache(() => prisma.teamMember.findMany({
  orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
}), ["team"], SITE_CONTENT_CACHE);

export const getTeam = async () =>
  (await getCachedTeam()).map((member) => ({
    ...member,
    createdAt: restoreNullableDate(member.createdAt),
    updatedAt: restoreNullableDate(member.updatedAt),
  }));

const getCachedHomepageLeaders = unstable_cache(async () => {
  const candidates = await prisma.teamMember.findMany({
    where: { designation: { contains: "Head" } },
    orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      designation: true,
      biography: true,
      researchInterests: true,
      affiliation: true,
      photoId: true,
    },
  });
  const researchHead = candidates.find((member) => {
    const designation = member.designation.toLowerCase();
    return designation.includes("research head") || designation.includes("lab head");
  }) ?? candidates.find((member) => {
    const designation = member.designation.toLowerCase();
    return designation.includes("head") && !designation.includes("associate");
  });
  return researchHead
    ? [{ ...researchHead, role: "Founder + Lab Head" }]
    : [];
}, ["homepage-leaders"], SITE_CONTENT_CACHE);

export const getHomepageLeaders = () => getCachedHomepageLeaders();

export const getTeamMember = cache((slug: string) =>
  prisma.teamMember.findUnique({
    where: { slug },
    include: {
      author: { select: { publications: {
        where: { publication: VISIBLE.publication },
        orderBy: { publication: { publicationYear: "desc" } },
        select: { publication: { select: publicationCardSelect } },
      } } },
      projects: { where: { project: VISIBLE.project }, select: { project: { select: { slug: true, title: true, summary: true, status: true } } } },
    },
  }));

const latestAnnouncement: Prisma.AnnouncementOrderByWithRelationInput[] = [{ publishedAt: "desc" }, { createdAt: "desc" }];
const announcementCardSelect = {
  id: true, slug: true, title: true, excerpt: true, content: true, category: true, authorName: true, publishedAt: true, featured: true, coverId: true,
} satisfies Prisma.AnnouncementSelect;
export type AnnouncementCardData = Prisma.AnnouncementGetPayload<{ select: typeof announcementCardSelect }>;

export const ANNOUNCEMENTS_PER_PAGE = 9;
export async function getAnnouncements({ category = "", page = 1 } = {}) {
  const where = { ...VISIBLE.announcement, ...(category ? { category } : {}) };
  const [total, items, categories] = await Promise.all([
    prisma.announcement.count({ where }),
    prisma.announcement.findMany({
      where, orderBy: [{ featured: "desc" }, ...latestAnnouncement],
      skip: (page - 1) * ANNOUNCEMENTS_PER_PAGE, take: ANNOUNCEMENTS_PER_PAGE, select: announcementCardSelect,
    }),
    prisma.announcement.findMany({ where: VISIBLE.announcement, distinct: ["category"], orderBy: { category: "asc" }, select: { category: true } }),
  ]);
  return { items, pages: Math.max(1, Math.ceil(total / ANNOUNCEMENTS_PER_PAGE)), categories: categories.map((c) => c.category) };
}

const getCachedLatestAnnouncements = unstable_cache((take: number) =>
  prisma.announcement.findMany({ where: VISIBLE.announcement, orderBy: latestAnnouncement, take, select: announcementCardSelect }),
["latest-announcements"], SITE_CONTENT_CACHE);

export const getLatestAnnouncements = async (take = 3) =>
  (await getCachedLatestAnnouncements(take)).map((announcement) => ({
    ...announcement,
    publishedAt: restoreNullableDate(announcement.publishedAt),
  }));

export const getPublicAnnouncement = cache((slug: string) =>
  prisma.announcement.findFirst({ where: { slug, ...VISIBLE.announcement } }));
