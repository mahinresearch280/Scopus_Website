import { notFound } from "next/navigation";
import { ProjectForm } from "@/components/admin/content-forms";
import { PageTitle } from "@/components/admin/page-title";
import { requireAdmin } from "@/lib/auth/guard";
import { toDateInput } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getProjectFormOptions } from "@/lib/queries/project-options";
import { uploadLimits } from "@/lib/upload-limits";

export const metadata = { title: "Edit project" };

export default async function EditProjectPage({ params }: PageProps<"/admin/projects/[id]">) {
  await requireAdmin("content:manage");
  const [p, options] = await Promise.all([
    prisma.project.findUnique({
      where: { id: (await params).id },
      include: {
        members: { orderBy: { position: "asc" } },
        publications: { select: { id: true } },
        researchVideos: { orderBy: { displayOrder: "asc" }, include: { videoFile: true, thumbnail: true } },
        materials: { orderBy: { displayOrder: "asc" }, include: { file: true } },
      },
    }),
    getProjectFormOptions(),
  ]);
  if (!p) notFound();
  return (
    <>
      <PageTitle title="Edit project" description={p.title} />
      <ProjectForm id={p.id} imageMb={uploadLimits().image} pdfMb={uploadLimits().pdf} videoMb={uploadLimits().video} {...options}
        videoFiles={p.researchVideos.map(({ videoFile, thumbnail }) => ({ videoFile, thumbnail }))}
        materialFiles={p.materials.map(({ file }) => ({ file, kind: file.kind === "PDF" ? "PDF" : "IMAGE" }))}
        values={{
        title: p.title, slug: p.slug, summary: p.summary, description: p.description ?? "", objectives: p.objectives ?? "", status: p.status, researchAreaId: p.researchAreaId ?? "",
        startDate: toDateInput(p.startDate), endDate: toDateInput(p.endDate), memberIds: p.members.map((m) => m.teamMemberId), publicationIds: p.publications.map((x) => x.id), coverId: p.coverId ?? "", published: p.published,
        researchVideos: p.researchVideos.map((video) => ({
          title: video.title, description: video.description ?? "", externalUrl: video.externalUrl ?? "", videoFileId: video.videoFileId ?? "",
          thumbnailId: video.thumbnailId ?? "", displayOrder: video.displayOrder, published: video.published,
        })),
        materials: p.materials.map((material) => ({
          title: material.title, description: material.description ?? "", mediaKind: material.file.kind === "PDF" ? "PDF" as const : "IMAGE" as const,
          fileId: material.fileId, displayOrder: material.displayOrder,
        })),
      }} />
    </>
  );
}
