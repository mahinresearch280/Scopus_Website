import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { prisma } from "./prisma";
import { SETTING_KEYS, type SiteSettings } from "./settings-schema";

/** All settings from the database. A key with no row reads as empty; text is never invented here. */
const getCachedSettings = unstable_cache(async (): Promise<SiteSettings> => {
  const rows = await prisma.websiteSetting.findMany();
  const stored = new Map(rows.map((r) => [r.key, r.value]));
  return Object.fromEntries(SETTING_KEYS.map((k) => [k, stored.get(k) ?? ""])) as SiteSettings;
}, ["site-settings"], { revalidate: 300, tags: ["site-content"] });

export const getSettings = cache(() => getCachedSettings());
