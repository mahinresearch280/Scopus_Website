import { TeamCategory } from "@/generated/prisma/enums";

export const TEAM_CATEGORY_LABELS: Record<TeamCategory, string> = {
  FOUNDING_MEMBER: "Founding members",
  CORE_TEAM: "Core team",
  RESEARCH_SCHOLAR: "Research scholars",
};

export function parseProfileLinks(value: string | null) {
  if (!value) return [];
  return value.split(/\r?\n/).flatMap((line) => {
    const separator = line.indexOf("|");
    if (separator < 1) return [];
    const label = line.slice(0, separator).trim();
    const url = line.slice(separator + 1).trim();
    try {
      if (!label || !["http:", "https:"].includes(new URL(url).protocol)) return [];
    } catch {
      return [];
    }
    return [{ label, url }];
  });
}
