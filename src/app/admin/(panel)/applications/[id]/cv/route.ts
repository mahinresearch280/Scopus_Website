import { Readable } from "node:stream";
import { NextResponse, type NextRequest } from "next/server";
import { can } from "@/lib/auth/permissions";
import { readSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { storage } from "@/lib/storage";

export const runtime = "nodejs";

const missing = () => new NextResponse("File not found", { status: 404, headers: { "Cache-Control": "no-store" } });

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await readSession();
  if (!admin || !can(admin.role, "content:manage")) return missing();

  const { id } = await params;
  const application = await prisma.researchApplication.findUnique({
    where: { id },
    select: { cv: { select: { key: true, mimeType: true, size: true, originalName: true, kind: true } } },
  });
  if (!application || application.cv.kind !== "CV") return missing();
  const stream = await storage().read(application.cv.key);
  if (!stream) return missing();

  const filename = application.cv.originalName;
  const ascii = filename.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return new NextResponse(Readable.toWeb(stream) as ReadableStream, {
    headers: {
      "Content-Type": application.cv.mimeType,
      "Content-Length": String(application.cv.size),
      "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
