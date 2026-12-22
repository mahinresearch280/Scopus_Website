import "server-only";
import { prisma } from "../prisma";

export async function getAnnouncementCategories(): Promise<string[]> {
  const used = await prisma.announcement.findMany({ distinct: ["category"], orderBy: { category: "asc" }, select: { category: true } });
  return [...new Set([...used.map((c) => c.category), "News", "Event", "Opportunity"])];
}
