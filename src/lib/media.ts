import "server-only";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import type { MediaKind } from "@/generated/prisma/enums";
import { env } from "./env";
import { prisma } from "./prisma";
import { MEDIA_SETTING_KEYS } from "./settings-schema";
import { storage } from "./storage";

export class UploadError extends Error {}

const ALLOWED_IMAGE_FORMATS = new Set(["jpeg", "png", "webp", "heif"]);
export const MAX_CV_BYTES = 5 * 1024 * 1024;

/**
 * Check the bytes, not the name or the browser's claimed type, then store under a random name.
 * Images are re-encoded to WebP, which also strips EXIF data and anything hidden in the file.
 */
export async function saveUpload(file: { data: Buffer; name: string; kind: MediaKind; adminId?: string }) {
  const maxMb = file.kind === "CV" ? 5 : file.kind === "PDF" ? env().MAX_PDF_MB : file.kind === "VIDEO" ? env().MAX_VIDEO_MB : env().MAX_IMAGE_MB;
  const maxBytes = file.kind === "CV" ? MAX_CV_BYTES : maxMb * 1024 * 1024;
  if (file.data.length === 0) throw new UploadError("This file is empty.");
  if (file.data.length > maxBytes) throw new UploadError(`This file is larger than ${maxMb} MB.`);

  let data = file.data;
  let mimeType = "application/pdf";
  let extension = "pdf";

  if (file.kind === "PDF" || file.kind === "CV") {
    const head = data.subarray(0, 5).toString("latin1");
    const tail = data.subarray(-2048).toString("latin1");
    if (head !== "%PDF-" || !tail.includes("%%EOF")) throw new UploadError("This is not a valid PDF file.");
  } else if (file.kind === "VIDEO") {
    const mp4Brands = new Set(["isom", "iso2", "mp41", "mp42", "avc1", "M4V ", "M4VH", "M4VP"]);
    const mp4 = data.length >= 12 && data.toString("ascii", 4, 8) === "ftyp" && mp4Brands.has(data.toString("ascii", 8, 12));
    const webm = data.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
    if (!mp4 && !webm) throw new UploadError("Use a valid MP4 or WebM video file.");
    mimeType = mp4 ? "video/mp4" : "video/webm";
    extension = mp4 ? "mp4" : "webm";
  } else {
    try {
      const image = sharp(data, { limitInputPixels: 50_000_000, failOn: "error" });
      const { format } = await image.metadata();
      if (!format || !ALLOWED_IMAGE_FORMATS.has(format)) throw new Error("format");
      data = await image.rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
    } catch {
      throw new UploadError("This image could not be read. Use a JPG, PNG or WebP file.");
    }
    mimeType = "image/webp";
    extension = "webp";
  }

  const now = new Date();
  const folder = `${file.kind.toLowerCase()}/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const key = `${folder}/${randomUUID()}.${extension}`;
  await storage().put(key, data, mimeType);
  try {
    const originalName = file.name.replace(/[\u0000-\u001f\u007f"\\/<>:|?*]+/g, "_").slice(0, 180) || `file.${extension}`;
    return await prisma.mediaFile.create({
      data: { key, kind: file.kind, mimeType, size: data.length, originalName, uploadedById: file.adminId },
      select: { id: true, originalName: true, size: true },
    });
  } catch (error) {
    await storage().delete(key);
    throw error;
  }
}

const UNREFERENCED = {
  publicationPdfs: { none: {} },
  publicationCovers: { none: {} },
  researchAreaCovers: { none: {} },
  projectCovers: { none: {} },
  memberPhotos: { none: {} },
  announcementCovers: { none: {} },
  applicationCv: { is: null },
  researchVideoFiles: { none: {} },
  researchVideoThumbnails: { none: {} },
  projectMaterials: { none: {} },
} as const;

/** Delete files nothing points to any more. Call after a save or delete has committed. */
export async function removeUnusedMedia(ids: (string | null | undefined)[]) {
  const wanted = ids.filter((id): id is string => Boolean(id));
  if (wanted.length) await removeWhereUnused({ id: { in: wanted } });
}

/** Files uploaded in a form that was never saved. */
export async function removeAbandonedUploads() {
  await removeWhereUnused({ createdAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } });
}

async function removeWhereUnused(where: { id?: { in: string[] }; createdAt?: { lt: Date } }) {
  const settings = await prisma.websiteSetting.findMany({ where: { key: { in: [...MEDIA_SETTING_KEYS] } } });
  const inSettings = settings.map((s) => s.value).filter(Boolean);
  const files = await prisma.mediaFile.findMany({ where: { AND: [where, { id: { notIn: inSettings } }], ...UNREFERENCED } });
  for (const file of files) {
    await prisma.mediaFile.delete({ where: { id: file.id } });
    await storage().delete(file.key).catch((error) => console.error("[media] could not delete", file.key, error));
  }
}

/** Throw if an id sent by a form is not a file of the expected kind. */
export async function assertMedia(id: string | null, kind: MediaKind) {
  if (!id) return;
  const file = await prisma.mediaFile.findUnique({ where: { id }, select: { kind: true } });
  if (file?.kind !== kind) throw new UploadError("The attached file could not be found. Upload it again.");
}
