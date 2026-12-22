import type { ApplicationStatus, ProjectStatus, PublicationStatus, PublicationType, RecruitmentStatus, Role } from "@/generated/prisma/enums";

/** Calendar dates (publication dates, project dates) are stored at UTC midnight and shown as-is. */
export function formatDate(date: Date | null | undefined, style: "long" | "short" = "long"): string {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: style === "long" ? "long" : "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** Moments in time (created, logged in) are shown in the site's time zone. */
export function formatDateTime(date: Date, withTime = true): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: process.env.SITE_TIMEZONE || "Asia/Dhaka",
  }).format(date);
}

export function formatAoeDeadline(date: Date): { aoe: string; dhaka: string } {
  const options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
  return {
    aoe: new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "Etc/GMT+12" }).format(date),
    dhaka: new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "Asia/Dhaka" }).format(date),
  };
}

export function formatAoeDate(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Etc/GMT+12" }).format(date);
}

export function daysUntil(date: Date, now = new Date()): number {
  return Math.max(0, Math.ceil((date.getTime() - now.getTime()) / 86_400_000));
}

export function relativeTime(date: Date, now = new Date()): string {
  const seconds = Math.round((now.getTime() - date.getTime()) / 1000);
  if (seconds < 60) return "Just now";
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (seconds < 3600) return rtf.format(-Math.floor(seconds / 60), "minute");
  if (seconds < 86400) return rtf.format(-Math.floor(seconds / 3600), "hour");
  if (seconds < 86400 * 14) return rtf.format(-Math.floor(seconds / 86400), "day");
  return formatDateTime(date, false);
}

/** Today's calendar date in the site's time zone, as YYYY-MM-DD. */
export function todayISO(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: process.env.SITE_TIMEZONE || "Asia/Dhaka" }).format(new Date());
}

export function toDateInput(date: Date | null | undefined): string {
  return date ? date.toISOString().slice(0, 10) : "";
}

export function toDhakaDateTimeLocal(date: Date | null | undefined): string {
  if (!date) return "";
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`;
}

export function toAoeDateInput(date: Date | null | undefined): string {
  return date ? new Date(date.getTime() - 12 * 60 * 60 * 1000).toISOString().slice(0, 10) : "";
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export const PUBLICATION_TYPE_LABELS: Record<PublicationType, string> = {
  JOURNAL_ARTICLE: "Journal article",
  CONFERENCE_PAPER: "Conference paper",
  BOOK_CHAPTER: "Book chapter",
  BOOK: "Book",
  PREPRINT: "Preprint",
  THESIS: "Thesis",
  TECHNICAL_REPORT: "Technical report",
  OTHER: "Other",
};

export const PUBLICATION_STATUS_LABELS: Record<PublicationStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  ARCHIVED: "Archived",
};

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  PLANNED: "Planned",
  ONGOING: "Ongoing",
  COMPLETED: "Completed",
};

export const RECRUITMENT_STATUS_LABELS: Record<RecruitmentStatus, string> = {
  RECRUITING: "Recruiting",
  IN_PROGRESS: "In progress",
  SUBMITTED: "Submitted",
  ACCEPTED: "Accepted",
  CLOSED: "Closed",
};

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  NEW: "New",
  SHORTLISTED: "Shortlisted",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
};

export const ROLE_LABELS: Record<Role, string> = { SUPER_ADMIN: "Super admin", ADMIN: "Admin" };

/** "Vol. 4, No. 2, pp. 10–18" */
export function volumeLine(p: { volume?: string | null; issue?: string | null; pages?: string | null }): string {
  return [p.volume && `Vol. ${p.volume}`, p.issue && `No. ${p.issue}`, p.pages && `pp. ${p.pages}`]
    .filter(Boolean)
    .join(", ");
}

export function venueOf(p: { journalName?: string | null; conferenceName?: string | null; publisher?: string | null }): string | null {
  return p.journalName || p.conferenceName || p.publisher || null;
}
