import { ArrowLeft, CalendarDays, Clock3, ExternalLink, FileText, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApplicationForm } from "@/components/public/application-form";
import { RecruitmentStatusBadge } from "@/components/public/cards";
import { PageHeader } from "@/components/public/page-parts";
import { buttonVariants } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { getPublicCollaborationProject } from "@/lib/queries/public";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

const POSITION_STATUS_LABELS = {
  OPEN: "Open",
  UNDER_REVIEW: "Under review",
  FILLED: "Filled",
} as const;

export async function generateMetadata({ params }: PageProps<"/collaborate/[area]/[project]">) {
  const { area, project: projectSlug } = await params;
  const project = await getPublicCollaborationProject(area, projectSlug);
  if (!project) notFound();
  return pageMetadata({
    title: project.title,
    description: project.highlightTasks,
    path: `/collaborate/${area}/${project.slug}`,
  });
}

export default async function CollaborationProjectPage({ params }: PageProps<"/collaborate/[area]/[project]">) {
  const { area, project: projectSlug } = await params;
  const project = await getPublicCollaborationProject(area, projectSlug);
  if (!project) notFound();

  const now = new Date();
  const closingDatePassed = Boolean(project.recruitmentClosesAt && project.recruitmentClosesAt <= now);
  const abstractDatePassed = Boolean(project.targetConference?.abstractDeadlineAt && project.targetConference.abstractDeadlineAt <= now);
  const abstractDeadlineMismatch = Boolean(
    project.targetConference?.abstractDeadlineAt &&
    (!project.recruitmentClosesAt || project.recruitmentClosesAt >= project.targetConference.abstractDeadlineAt),
  );
  const isRecruitmentClosed = closingDatePassed || abstractDatePassed || abstractDeadlineMismatch;
  const displayedStatus = isRecruitmentClosed && project.status === "RECRUITING" ? "CLOSED" : project.status;
  const openPositions = project.status === "RECRUITING" && !closingDatePassed && !abstractDatePassed && !abstractDeadlineMismatch
    ? project.positions.filter((position) => position.status === "OPEN")
    : [];
  const applyUrl = `/collaborate/${project.researchArea.slug}/${project.slug}#apply`;

  return (
    <>
      <PageHeader
        title={project.title}
        crumbs={[
          { label: "Collaborate", href: "/collaborate" },
          { label: project.researchArea.name, href: `/collaborate/${project.researchArea.slug}` },
          { label: project.title },
        ]}
      />
      <div className="shell py-10 sm:py-14">
        <Link href={`/collaborate/${project.researchArea.slug}`} className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary">
          <ArrowLeft className="size-4" aria-hidden />
          All {project.researchArea.name} opportunities
        </Link>

        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-8">
            <section aria-label="Project recruitment status">
              <div className="flex flex-wrap items-center gap-3">
                <RecruitmentStatusBadge status={displayedStatus} />
                <span className="text-sm text-muted-foreground">
                  {openPositions.length} open {openPositions.length === 1 ? "position" : "positions"}
                </span>
              </div>
            </section>

            {project.highlightTasks && (
              <section aria-labelledby="highlights-heading">
                <h2 id="highlights-heading" className="text-xl font-semibold">Project highlights and student tasks</h2>
                <ul className="mt-3 grid gap-2">
                  {project.highlightTasks.split(/\r?\n/).map((task) => task.trim()).filter(Boolean).map((task, index) => (
                    <li key={`${index}-${task}`} className="rounded-lg border bg-card px-4 py-3 leading-relaxed text-muted-foreground">{task}</li>
                  ))}
                </ul>
              </section>
            )}

            <section aria-labelledby="positions-heading">
              <div className="mb-4 flex items-center gap-2">
                <Users className="size-5 text-primary" aria-hidden />
                <h2 id="positions-heading" className="text-xl font-semibold">Authorship positions</h2>
              </div>
              {project.positions.length ? (
                <div className="overflow-x-auto rounded-xl border bg-card">
                  <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                    <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                      <tr>
                        <th scope="col" className="px-4 py-3">Position</th>
                        <th scope="col" className="px-4 py-3">Name</th>
                        <th scope="col" className="px-4 py-3">Role</th>
                        <th scope="col" className="px-4 py-3">Responsibility</th>
                        <th scope="col" className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {project.positions.map((position) => (
                        <tr key={position.id}>
                          <td className="px-4 py-3 font-medium">Position {position.number}</td>
                          <td className="px-4 py-3">{position.listedConsent ? position.displayName || "—" : "—"}</td>
                          <td className="px-4 py-3">{position.listedConsent ? position.displayRole || "—" : "—"}</td>
                          <td className="max-w-sm whitespace-pre-line px-4 py-3 text-muted-foreground">{position.responsibility || "—"}</td>
                          <td className="px-4 py-3">{POSITION_STATUS_LABELS[position.status]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">No authorship positions are currently listed.</p>
              )}
            </section>

            <section className="rounded-2xl border border-primary/15 bg-accent/50 p-5 sm:p-6" aria-labelledby="authorship-note">
              <h2 id="authorship-note" className="font-semibold">About authorship</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Applying or being selected does not guarantee authorship. Authorship depends on real scholarly contribution. No payment is requested for a position.
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Recruitment closes before the target conference&apos;s abstract deadline. Some venues do not allow authors to be added after that deadline.
              </p>
            </section>

            {openPositions.length > 0 && (
              <section id="apply" className="scroll-mt-24 space-y-4" aria-labelledby="apply-heading">
                <div>
                  <h2 id="apply-heading" className="text-xl font-semibold">Apply with your CV</h2>
                  <p className="mt-2 leading-relaxed text-muted-foreground">Complete the form for one open position. Applications are reviewed by the research team.</p>
                </div>
                <ApplicationForm
                  projectId={project.id}
                  projectTitle={project.title}
                  positions={openPositions.map(({ id, number, responsibility }) => ({ id, number, responsibility }))}
                />
              </section>
            )}
          </div>

          <aside className="space-y-5 lg:sticky lg:top-24">
            <section className="rounded-2xl border bg-card p-5 shadow-card sm:p-6" aria-label="Project details">
              <h2 className="font-semibold">Project details</h2>
              <dl className="mt-4 space-y-4 text-sm">
                <div>
                  <dt className="flex items-center gap-2 font-medium"><FileText className="size-4 text-primary" aria-hidden />Required skills</dt>
                  <dd className="mt-1 whitespace-pre-line pl-6 text-muted-foreground">{project.requiredSkills || "TBA"}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-2 font-medium"><Clock3 className="size-4 text-primary" aria-hidden />Weekly time needed</dt>
                  <dd className="mt-1 pl-6 text-muted-foreground">{project.weeklyHours ? `${project.weeklyHours} hours per week` : "TBA"}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-2 font-medium"><CalendarDays className="size-4 text-primary" aria-hidden />Internal team deadline</dt>
                  <dd className="mt-1 pl-6 text-muted-foreground">{project.internalDeadlineAt ? formatDateTime(project.internalDeadlineAt) : "TBA"}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-2 font-medium"><CalendarDays className="size-4 text-primary" aria-hidden />Recruitment deadline</dt>
                  <dd className="mt-1 pl-6 text-muted-foreground">{project.recruitmentClosesAt ? formatDateTime(project.recruitmentClosesAt) : "TBA"}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-2 font-medium">Target conference</dt>
                  <dd className="mt-1 pl-6">
                    {project.targetConference ? (
                      <Link href={`/conferences#${project.targetConference.slug}`} className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline">
                        {project.targetConference.name}
                        <ExternalLink className="size-3.5" aria-hidden />
                      </Link>
                    ) : (
                      <span className="text-muted-foreground">TBA</span>
                    )}
                  </dd>
                </div>
                {project.targetConference?.abstractDeadlineAt && (
                  <div>
                    <dt className="font-medium">Abstract deadline</dt>
                    <dd className="mt-1 pl-6 text-muted-foreground">{formatDateTime(project.targetConference.abstractDeadlineAt)}</dd>
                  </div>
                )}
              </dl>
              {project.targetConference && (
                <Link href="/conferences" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline">
                  Conference information
                  <ExternalLink className="size-3.5" aria-hidden />
                </Link>
              )}
              {openPositions.length > 0 && (
                <Link href={applyUrl} className={cn(buttonVariants(), "mt-6 w-full")}>
                  Apply with CV
                </Link>
              )}
            </section>
          </aside>
        </div>
      </div>
    </>
  );
}
