import { NextResponse, type NextRequest } from "next/server";
import { readSession } from "@/lib/auth/session";
import { can } from "@/lib/auth/permissions";
import { env } from "@/lib/env";
import { removeAbandonedUploads, saveUpload, UploadError } from "@/lib/media";
import { consume } from "@/lib/rate-limit";

export const runtime = "nodejs";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: NextRequest) {
  // Route handlers do not get the Origin check that Server Actions have, so do it here (CSRF).
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || new URL(origin).host !== host) return fail("This request did not come from the admin.", 403);

  const admin = await readSession();
  if (!admin) return fail("Your session has ended. Sign in again to upload.", 401);
  if (!can(admin.role, "content:manage")) return fail("Your role does not allow uploads.", 403);
  if (!(await consume("uploadPerAdmin", admin.id))) return fail("Too many uploads. Wait a few minutes and try again.", 429);

  const limit = Math.max(env().MAX_PDF_MB, env().MAX_IMAGE_MB, env().MAX_VIDEO_MB) * 1024 * 1024 + 64 * 1024;
  const length = Number(request.headers.get("content-length"));
  if (!length) return fail("The upload has no size.", 411);
  if (length > limit) return fail("This file is too large.", 413);

  try {
    const form = await request.formData();
    const file = form.get("file");
    const kind = form.get("kind");
    if (!(file instanceof File) || (kind !== "PDF" && kind !== "IMAGE" && kind !== "VIDEO")) return fail("Choose a file to upload.", 400);
    const saved = await saveUpload({ data: Buffer.from(await file.arrayBuffer()), name: file.name, kind, adminId: admin.id });
    await removeAbandonedUploads().catch((error) => console.error("[media] clean-up", error));
    return NextResponse.json(saved, { status: 201 });
  } catch (error) {
    if (error instanceof UploadError) return fail(error.message, 422);
    console.error("[upload]", error);
    return fail("The file could not be saved. Try again.", 500);
  }
}
