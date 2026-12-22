import { RecruitmentProjectForm } from "@/components/admin/recruitment-forms";
import { PageTitle } from "@/components/admin/page-title";
import { requireAdmin } from "@/lib/auth/guard";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "New collaboration project" };

export default async function NewCollaborationProjectPage() {
  await requireAdmin("content:manage");
  const [areas, conferences] = await Promise.all([
    prisma.researchArea.findMany({ orderBy: [{ displayOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
    prisma.conference.findMany({ where: { published: true }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  return (
    <>
      <PageTitle title="New collaboration project" description="Create a private draft first. No project, slot, or team member is public until you publish it." />
      <RecruitmentProjectForm
        values={{
          title: "", slug: "", researchAreaId: areas[0]?.id ?? "", problemSummary: "", objectives: "",
          highlightTasks: "", novelty: "", methodology: "", datasetPlan: "", results: "",
          expectedContribution: "", requiredSkills: "", weeklyHours: "", internalDeadlineAt: "", recruitmentClosesAt: "",
          status: "CLOSED", targetConferenceId: "", displayOrder: "0", published: false,
        }}
        areas={areas.map((area) => ({ value: area.id, label: area.name }))}
        conferences={conferences.map((conference) => ({ value: conference.id, label: conference.name }))}
      />
    </>
  );
}
