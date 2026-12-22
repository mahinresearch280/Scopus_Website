import { z } from "zod";
import { SLUG_PATTERN } from "../slug";

/** Optional text: blank, null and undefined all become null. */
export const optionalText = (max: number) =>
  z.string().trim().max(max, `Keep this under ${max.toLocaleString("en")} characters.`).nullish().transform((v) => v || null);

export const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required.`).max(max, `Keep this under ${max.toLocaleString("en")} characters.`);

const isHttpUrl = (v: string) => {
  try {
    return ["http:", "https:"].includes(new URL(v).protocol);
  } catch {
    return false;
  }
};

/** Only http(s), which also blocks javascript: links. */
export const optionalUrl = z
  .string().trim().max(500, "This address is too long.").nullish()
  .transform((v) => v || null)
  .refine((v) => v === null || isHttpUrl(v), "Enter a full address starting with https://");

export const optionalEmail = z
  .string().trim().max(200).nullish()
  .transform((v) => v || null)
  .refine((v) => v === null || z.email().safeParse(v).success, "Enter a valid email address.");

/** Blank means "generate from the title". */
export const slugField = z
  .string().trim().max(100, "Keep this under 100 characters.").nullish()
  .transform((v) => v || null)
  .refine((v) => v === null || SLUG_PATTERN.test(v), "Use lowercase letters, numbers and single hyphens.");

const parseDay = (v: string) => {
  const d = new Date(`${v}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v ? null : d;
};

/** A calendar date from <input type="date">, stored at UTC midnight. */
export const optionalDate = z
  .string().trim().nullish()
  .transform((v, ctx) => {
    if (!v) return null;
    const day = parseDay(v);
    if (day) return day;
    ctx.addIssue({ code: "custom", message: "Enter a valid date." });
    return z.NEVER;
  });

export const optionalDhakaDateTime = z.string().trim().nullish().transform((v, ctx) => {
  if (!v) return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) {
    ctx.addIssue({ code: "custom", message: "Enter a valid Dhaka date and time." });
    return z.NEVER;
  }
  const date = new Date(`${v}:00+06:00`);
  if (Number.isNaN(date.getTime())) {
    ctx.addIssue({ code: "custom", message: "Enter a valid Dhaka date and time." });
    return z.NEVER;
  }
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value;
  const wallTime = `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
  if (wallTime !== v) {
    ctx.addIssue({ code: "custom", message: "Enter a valid Dhaka date and time." });
    return z.NEVER;
  }
  return date;
});

export const optionalAoeDate = z.string().trim().nullish().transform((v, ctx) => {
  if (!v) return null;
  if (!parseDay(v)) {
    ctx.addIssue({ code: "custom", message: "Enter a valid calendar date." });
    return z.NEVER;
  }
  return new Date(`${v}T23:59:00-12:00`);
});

export const mediaId = z.string().max(40).nullish().transform((v) => v || null);
export const idSchema = z.object({ id: z.string().min(1).max(40) });
export const richText = optionalText(100_000);
export const order = z.coerce.number("Enter a number.").int("Enter a whole number.").min(0).max(9999);
