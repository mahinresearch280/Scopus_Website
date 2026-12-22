import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { VISIBLE } from "@/lib/queries/public";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const select = { slug: true, updatedAt: true } as const;
  const [publications, areas, projects, team, announcements] = await Promise.all([
    prisma.publication.findMany({ where: VISIBLE.publication, select, take: 40_000 }),
    prisma.researchArea.findMany({ where: VISIBLE.area, select }),
    prisma.project.findMany({ where: VISIBLE.project, select }),
    prisma.teamMember.findMany({ select }),
    prisma.announcement.findMany({ where: VISIBLE.announcement, select }),
  ]);
  const base = env().SITE_URL;
  const group = (path: string, rows: { slug: string; updatedAt: Date }[]) =>
    rows.map((r) => ({ url: `${base}/${path}/${r.slug}`, lastModified: r.updatedAt }));
  return [
    ...["", "/about", "/research", "/publications", "/projects", "/team", "/announcements", "/contact", "/privacy", "/terms"].map((p) => ({ url: `${base}${p}` })),
    ...group("publications", publications), ...group("research", areas), ...group("projects", projects),
    ...group("team", team), ...group("announcements", announcements),
  ];
}
