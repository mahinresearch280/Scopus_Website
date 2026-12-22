import type { Metadata } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/auth/guard";
import { relativeTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { template: "%s | Admin", default: "Admin" }, robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  const where = { isRead: false, archivedAt: null };
  const [settings, count, latest, jar] = await Promise.all([
    getSettings(),
    prisma.contactMessage.count({ where }),
    prisma.contactMessage.findMany({ where, orderBy: { createdAt: "desc" }, take: 5, select: { id: true, name: true, subject: true, createdAt: true } }),
    cookies(),
  ]);
  return (
    <AdminShell
      admin={{ name: admin.name, email: admin.email, role: admin.role }}
      siteName={settings.labShortName || "Admin"}
      unread={{ count, latest: latest.map(({ createdAt, ...m }) => ({ ...m, when: relativeTime(createdAt) })) }}
      defaultCollapsed={jar.get("admin_sidebar")?.value === "collapsed"}
    >
      {children}
    </AdminShell>
  );
}
