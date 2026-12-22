import "server-only";
import type { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { can, type Permission } from "./auth/permissions";
import { readSession, type CurrentAdmin } from "./auth/session";
import { fieldErrorsOf, type ActionResult } from "./action-result";

/** Throw inside an action to show the message to the user, optionally beside a form field. */
export class ActionError extends Error {
  constructor(message: string, public field?: string) {
    super(message);
  }
}

/**
 * Every admin mutation goes through here: authenticate, authorise, validate, run, report.
 * Next.js already rejects Server Action calls whose Origin does not match the host (CSRF).
 */
export function adminAction<S extends z.ZodType, R>(
  permission: Permission | null,
  schema: S,
  handler: (input: z.output<S>, admin: CurrentAdmin) => Promise<R>,
) {
  return async (raw: z.input<S>): Promise<ActionResult<R>> => {
    const admin = await readSession();
    if (!admin) return { ok: false, error: "Your session has ended. Sign in again to continue." };
    if (permission && !can(admin.role, permission)) return { ok: false, error: "Your role does not allow this." };

    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      return { ok: false, error: "Some fields need attention.", fieldErrors: fieldErrorsOf(parsed.error) };
    }
    try {
      return { ok: true, data: await handler(parsed.data, admin) };
    } catch (error) {
      if (error instanceof ActionError) {
        return { ok: false, error: error.message, fieldErrors: error.field ? { [error.field]: error.message } : undefined };
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2025") return { ok: false, error: "This item no longer exists. It may have been deleted by someone else." };
        if (error.code === "P2002") return { ok: false, error: "Another item already uses one of these values." };
      }
      console.error("[admin action]", error);
      return { ok: false, error: "Something went wrong and nothing was saved. Try again." };
    }
  };
}
