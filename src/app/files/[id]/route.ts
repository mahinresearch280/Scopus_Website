import { Readable } from "node:stream";
import type { NextRequest } from "next/server";
import { readSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { VISIBLE } from "@/lib/queries/public";
import { storage } from "@/lib/storage";

export const runtime = "nodejs";

const missing = () => new Response("File not found", { status: 404, headers: { "Cache-Control": "no-store" } });

/** "bytes=0-99", "bytes=100-" or "bytes=-500". Anything else is ignored and the whole file is sent. */
function parseRange(header: string | null, size: number) {
  const m = header?.match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (!m[1] && !m[2])) return null;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  return start <= end && start < size ? { start, end } : ("invalid" as const);
}

/**
 * The only way to reach an uploaded file. Documents and videos are public only while attached
 * to published content; otherwise a signed-in administrator is required.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const file = await prisma.mediaFile.findUnique({
    where: { id },
    include: {
      publicationPdfs: { where: VISIBLE.publication, select: { slug: true }, take: 1 },
      projectMaterials: { where: { project: { is: VISIBLE.project } }, select: { id: true }, take: 1 },
      researchVideoFiles: {
        where: {
          published: true,
          OR: [{ researchArea: { is: VISIBLE.area } }, { project: { is: VISIBLE.project } }],
        },
        select: { id: true },
        take: 1,
      },
    },
  });
  if (!file) return missing();

  const isPdf = file.kind === "PDF" || file.kind === "CV";
  const paper = file.publicationPdfs[0];
  const isPublicAsset = Boolean(paper || file.projectMaterials.length || file.researchVideoFiles.length);
  if (file.kind === "CV" && !(await readSession())) return missing();
  if ((file.kind === "PDF" || file.kind === "VIDEO") && !isPublicAsset && !(await readSession())) return missing();

  const headers = new Headers({
    "Content-Type": file.mimeType,
    "X-Content-Type-Options": "nosniff",
    "Accept-Ranges": "bytes",
    "Cache-Control": isPdf || (file.kind === "VIDEO" && !isPublicAsset)
      ? "private, no-store"
      : file.kind === "VIDEO" ? "public, max-age=3600" : "public, max-age=31536000, immutable",
  });
  if (isPdf) {
    const material = file.projectMaterials[0];
    const name = paper ? `${paper.slug}.pdf` : file.originalName;
    const ascii = name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
    const mode = request.nextUrl.searchParams.has("view") || Boolean(material) ? "inline" : "attachment";
    headers.set("Content-Disposition", `${mode}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`);
  }

  const range = parseRange(request.headers.get("range"), file.size);
  if (range === "invalid") return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${file.size}` } });
  const stream = await storage().read(file.key, range ?? undefined);
  if (!stream) return missing();
  headers.set("Content-Length", String(range ? range.end - range.start + 1 : file.size));
  if (range) headers.set("Content-Range", `bytes ${range.start}-${range.end}/${file.size}`);
  return new Response(Readable.toWeb(stream) as ReadableStream, { status: range ? 206 : 200, headers });
}
