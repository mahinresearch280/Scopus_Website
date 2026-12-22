import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Split a textarea value into trimmed, non-empty lines. */
export function lines(value: string | null | undefined): string[] {
  return (value ?? "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export function fileUrl(id: string | null | undefined): string | null {
  return id ? `/files/${id}` : null;
}

export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max * 0.6))}…`;
}

/** The value if it is one of the enum's own members, for reading enums from the address bar. */
export function enumValue<T extends Record<string, string>>(members: T, value: string): T[keyof T] | undefined {
  return Object.values(members).includes(value) ? (value as T[keyof T]) : undefined;
}
