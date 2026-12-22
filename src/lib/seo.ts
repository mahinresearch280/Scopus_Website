import "server-only";
import type { Metadata } from "next";
import { env } from "./env";
import { getSettings } from "./settings";
import { truncate } from "./utils";

interface PageMeta {
  title?: string;
  description?: string | null;
  path: string;
  imageId?: string | null;
  type?: "website" | "article";
}

export async function pageMetadata({ title, description, path, imageId, type = "website" }: PageMeta): Promise<Metadata> {
  const s = await getSettings();
  const desc = truncate((description || s.seoDescription).replace(/\s+/g, " ").trim(), 300) || undefined;
  const image = imageId || s.seoImageId;
  const images = [image ? `/files/${image}` : "/og"];
  const shareTitle = title ?? s.seoTitle;
  return {
    metadataBase: new URL(env().SITE_URL),
    title: title ? `${title} | ${s.seoTitle}` : s.seoTitle,
    description: desc,
    alternates: { canonical: path },
    openGraph: { title: shareTitle, description: desc, url: path, siteName: s.labName, type, images },
    twitter: { card: "summary_large_image", title: shareTitle, description: desc, images },
    ...(s.maintenanceMode === "true" ? { robots: { index: false, follow: false } } : {}),
  };
}

/** Escape "<" so text in the data cannot close the script tag. */
export const jsonLd = (data: object) => JSON.stringify(data).replace(/</g, "\\u003c");
