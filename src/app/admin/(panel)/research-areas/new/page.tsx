import { ResearchAreaForm } from "@/components/admin/content-forms";
import { PageTitle } from "@/components/admin/page-title";
import { requireAdmin } from "@/lib/auth/guard";
import { prisma } from "@/lib/prisma";
import { uploadLimits } from "@/lib/upload-limits";

export const metadata = { title: "New research area" };

export default async function NewResearchAreaPage() {
  await requireAdmin("content:manage");
  const last = await prisma.researchArea.aggregate({ _max: { displayOrder: true } });
  return (
    <>
      <PageTitle title="New research area" />
      <ResearchAreaForm imageMb={uploadLimits().image} videoMb={uploadLimits().video}
        values={{ name: "", slug: "", summary: "", description: "", icon: "sparkles", coverId: "", displayOrder: (last._max.displayOrder ?? 0) + 1, published: false, researchVideos: [] }} />
    </>
  );
}
