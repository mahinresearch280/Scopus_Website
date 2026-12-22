import { notFound } from "next/navigation";
import { ResearchAreaForm } from "@/components/admin/content-forms";
import { PageTitle } from "@/components/admin/page-title";
import { requireAdmin } from "@/lib/auth/guard";
import { prisma } from "@/lib/prisma";
import { uploadLimits } from "@/lib/upload-limits";

export const metadata = { title: "Edit research area" };

export default async function EditResearchAreaPage({ params }: PageProps<"/admin/research-areas/[id]">) {
  await requireAdmin("content:manage");
  const a = await prisma.researchArea.findUnique({
    where: { id: (await params).id },
    include: { researchVideos: { orderBy: { displayOrder: "asc" }, include: { videoFile: true, thumbnail: true } } },
  });
  if (!a) notFound();
  return (
    <>
      <PageTitle title="Edit research area" description={a.name} />
      <ResearchAreaForm id={a.id} imageMb={uploadLimits().image} videoMb={uploadLimits().video}
        videoFiles={a.researchVideos.map(({ videoFile, thumbnail }) => ({ videoFile, thumbnail }))}
        values={{
          name: a.name, slug: a.slug, summary: a.summary, description: a.description ?? "", icon: a.icon, coverId: a.coverId ?? "", displayOrder: a.displayOrder, published: a.published,
          researchVideos: a.researchVideos.map((video) => ({
            title: video.title, description: video.description ?? "", externalUrl: video.externalUrl ?? "", videoFileId: video.videoFileId ?? "",
            thumbnailId: video.thumbnailId ?? "", displayOrder: video.displayOrder, published: video.published,
          })),
        }} />
    </>
  );
}
