import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";
import type { MediaKind } from "@/generated/prisma/enums";
import { ActionError } from "./action";
import { assertMedia, UploadError } from "./media";
import { uniqueSlug } from "./slug";

/** Use the slug from the form if it is free, or derive one from the title. */
export async function pickSlug(
  wanted: string | null,
  title: string,
  find: (slug: string) => Promise<{ id: string } | null>,
  currentId?: string,
) {
  const isTaken = async (slug: string) => {
    const other = await find(slug);
    return Boolean(other && other.id !== currentId);
  };
  if (!wanted) return uniqueSlug(title, isTaken);
  if (await isTaken(wanted)) throw new ActionError("Another item already uses this URL.", "slug");
  return wanted;
}

export async function checkImage(id: string | null, field: string) {
  await checkMedia(id, "IMAGE", field);
}

export async function checkMedia(id: string | null, kind: MediaKind, field: string) {
  try {
    await assertMedia(id, kind);
  } catch (e) {
    throw new ActionError(e instanceof UploadError ? e.message : "Upload the file again.", field);
  }
}

/** Public pages render on request; this clears the browser-side router cache after a change. */
export const refreshSite = () => {
  revalidateTag("site-content", { expire: 0 });
  revalidatePath("/", "layout");
};
