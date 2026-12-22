import { notFound } from "next/navigation";
import { AuthorPositionsEditor, CloseRecruitmentButton, RecruitmentProjectForm } from "@/components/admin/recruitment-forms";
import { PageTitle } from "@/components/admin/page-title";
import { Card, CardContent } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth/guard";
import { toDhakaDateTimeLocal } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Edit collaboration project" };

export default async function EditCollaborationProjectPage({ params }: PageProps<"/admin/collaborations/[id]">) {
  await requireAdmin("content:manage");
  const id = (await params).id;
  const [project, areas, conferences] = await Promise.all([
    prisma.recruitmentProject.findUnique({
      where: { id },
      include: { positions: { orderBy: { number: "asc" }, include: { _count: { select: { applications: true } } } } },
    }),
    prisma.researchArea.findMany({ orderBy: [{ displayOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
    prisma.conference.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, published: true } }),
  ]);
  if (!project) notFound();
  return (
    <>
      <PageTitle title="Edit collaboration project" description={project.title}>
        {project.status !== "CLOSED" && <CloseRecruitmentButton projectId={project.id} />}
      </PageTitle>
      <RecruitmentProjectForm
        id={project.id}
        values={{
          title: project.title,
          slug: project.slug,
          researchAreaId: project.researchAreaId,
          highlightTasks: project.highlightTasks ?? "",
          novelty: project.novelty ?? "",
          methodology: project.methodology ?? "",
          datasetPlan: project.datasetPlan ?? "",
          results: project.results ?? "",
          problemSummary: project.problemSummary ?? "",
          objectives: project.objectives ?? "",
          expectedContribution: project.expectedContribution ?? "",
          requiredSkills: project.requiredSkills ?? "",
          weeklyHours: project.weeklyHours?.toString() ?? "",
          internalDeadlineAt: toDhakaDateTimeLocal(project.internalDeadlineAt),
          recruitmentClosesAt: toDhakaDateTimeLocal(project.recruitmentClosesAt),
          status: project.status,
          targetConferenceId: project.targetConferenceId ?? "",
          displayOrder: project.displayOrder.toString(),
          published: project.published,
        }}
        areas={areas.map((area) => ({ value: area.id, label: area.name }))}
        conferences={conferences.map((conference) => ({ value: conference.id, label: `${conference.name}${conference.published ? "" : " (draft)"}` }))}
      />
      <section className="mt-10">
        <PageTitle title="Author positions" description="Add only the number of positions the team is actually able to support. Names and roles are public only when listing consent is recorded." />
        {project.positions.length === 0 && (
          <Card className="mb-5 border-dashed shadow-none"><CardContent className="text-sm text-muted-foreground">No positions are listed. Draft projects can remain empty until the team confirms capacity.</CardContent></Card>
        )}
        <AuthorPositionsEditor
          projectId={project.id}
          positions={project.positions.map((position) => ({
            id: position.id,
            recruitmentProjectId: position.recruitmentProjectId,
            number: position.number,
            displayName: position.displayName,
            displayRole: position.displayRole,
            responsibility: position.responsibility,
            listedConsent: position.listedConsent,
            status: position.status,
            applicationCount: position._count.applications,
          }))}
        />
      </section>
    </>
  );
}
