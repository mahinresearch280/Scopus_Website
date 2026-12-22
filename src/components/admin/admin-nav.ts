import { BookOpen, CalendarDays, FlaskConical, FolderKanban, History, LayoutDashboard, Mail, Megaphone, Settings, ShieldCheck, UserRoundPlus, Users, type LucideIcon } from "lucide-react";
import type { Permission } from "@/lib/auth/permissions";

export const ADMIN_NAV: { href: string; label: string; icon: LucideIcon; permission: Permission; badge?: "unread" }[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, permission: "content:manage" },
  { href: "/admin/publications", label: "Publications", icon: BookOpen, permission: "content:manage" },
  { href: "/admin/research-areas", label: "Research Areas", icon: FlaskConical, permission: "content:manage" },
  { href: "/admin/projects", label: "Projects", icon: FolderKanban, permission: "content:manage" },
  { href: "/admin/collaborations", label: "Collaboration", icon: UserRoundPlus, permission: "content:manage" },
  { href: "/admin/applications", label: "Applications", icon: Users, permission: "content:manage" },
  { href: "/admin/conferences", label: "Conferences", icon: CalendarDays, permission: "content:manage" },
  { href: "/admin/team", label: "Team Members", icon: Users, permission: "content:manage" },
  { href: "/admin/announcements", label: "Announcements", icon: Megaphone, permission: "content:manage" },
  { href: "/admin/messages", label: "Contact Messages", icon: Mail, permission: "messages:manage", badge: "unread" },
  { href: "/admin/settings", label: "Website Settings", icon: Settings, permission: "settings:manage" },
  { href: "/admin/users", label: "Admin Users", icon: ShieldCheck, permission: "users:manage" },
  { href: "/admin/activity", label: "Activity Logs", icon: History, permission: "logs:view" },
];

const EXTRA: Record<string, string> = { new: "New", search: "Search", profile: "Your account", preview: "Preview" };

export function adminCrumbs(pathname: string): { label: string; href?: string }[] {
  const parts = pathname.split("/").filter(Boolean).slice(1);
  if (!parts.length) return [{ label: "Overview" }];
  const crumbs = parts.map((part, i) => {
    const href = `/admin/${parts.slice(0, i + 1).join("/")}`;
    const label = ADMIN_NAV.find((n) => n.href === href)?.label ?? EXTRA[part] ?? (parts[0] === "messages" ? "Message" : "Edit");
    return { label, href: i < parts.length - 1 ? href : undefined };
  });
  return [{ label: "Overview", href: "/admin" }, ...crumbs];
}
