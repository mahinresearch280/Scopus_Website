"use server";

import { adminAction } from "@/lib/action";
import { logActivity } from "@/lib/activity";
import { checkImage, refreshSite } from "@/lib/content-helpers";
import { removeUnusedMedia } from "@/lib/media";
import { prisma } from "@/lib/prisma";
import { sanitizeRichText } from "@/lib/sanitize";
import { SETTING_KEYS, SETTINGS } from "@/lib/settings-schema";
import { settingsSchema } from "@/lib/validations/admin";

export const saveSettings = adminAction("settings:manage", settingsSchema, async (input, admin) => {
  const stored = new Map((await prisma.websiteSetting.findMany()).map((r) => [r.key, r.value]));
  const changed: { key: (typeof SETTING_KEYS)[number]; value: string }[] = [];
  for (const key of SETTING_KEYS) {
    const raw = input[key];
    const value = (SETTINGS[key].type === "richtext" ? sanitizeRichText(raw) : raw) ?? "";
    if (value === (stored.get(key) ?? "")) continue;
    if (SETTINGS[key].type === "image") await checkImage(value || null, key);
    changed.push({ key, value });
  }
  if (!changed.length) return { changed: 0 };

  await prisma.$transaction(async (tx) => {
    for (const { key, value } of changed) {
      await tx.websiteSetting.upsert({ where: { key }, create: { key, value }, update: { value } });
    }
    const maintenance = changed.find((c) => c.key === "maintenanceMode");
    if (maintenance) await logActivity(admin, maintenance.value === "true" ? "turned on" : "turned off", "Settings", { label: "Maintenance mode" }, tx);
    const others = changed.filter((c) => c.key !== "maintenanceMode").map((c) => SETTINGS[c.key].label);
    if (others.length) await logActivity(admin, "updated", "Settings", { label: others.join(", ") }, tx);
  });
  await removeUnusedMedia(changed.filter((c) => SETTINGS[c.key].type === "image").map((c) => stored.get(c.key)));
  refreshSite();
  return { changed: changed.length };
});
