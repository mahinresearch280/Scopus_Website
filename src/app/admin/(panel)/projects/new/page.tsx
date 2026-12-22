import { ProjectForm } from "@/components/admin/content-forms";
import { PageTitle } from "@/components/admin/page-title";
import { requireAdmin } from "@/lib/auth/guard";
import { getProjectFormOptions } from "@/lib/queries/project-options";
import { uploadLimits } from "@/lib/upload-limits";

export const metadata = { title: "New project" };

export default async function NewProjectPage() {
  await requireAdmin("content:manage");
  const options = await getProjectFormOptions();
  return (
    <>
      <PageTitle title="New project" />
      <ProjectForm imageMb={uploadLimits().image} pdfMb={uploadLimits().pdf} videoMb={uploadLimits().video} {...options}
        values={{
          title: "", slug: "", summary: "", description: "", objectives: "", status: "PLANNED", researchAreaId: "", startDate: "", endDate: "",
          memberIds: [], publicationIds: [], coverId: "", published: false, researchVideos: [], materials: [],
        }} />
    </>
  );
}
