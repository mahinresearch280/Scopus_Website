import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import type { CurrentAdmin } from "./auth/session";
import { prisma } from "./prisma";

export type EntityType =
  | "Publication" | "Research area" | "Project" | "Team member" | "Announcement"
  | "Recruitment project" | "Author position" | "Research application" | "Conference"
  | "Message" | "Settings" | "Admin user" | "Account";

/** Pass the transaction client so the log entry and the change succeed or fail together. */
export async function logActivity(
  admin: Pick<CurrentAdmin, "id" | "name">,
  action: string,
  entityType: EntityType,
  entity: { id?: string | null; label: string },
  db: Prisma.TransactionClient = prisma,
) {
  await db.activityLog.create({
    data: { adminId: admin.id, adminName: admin.name, action, entityType, entityId: entity.id ?? null, entityLabel: entity.label },
  });
}
