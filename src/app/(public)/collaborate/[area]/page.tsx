import { ArrowUpRight, Lightbulb } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RecruitmentStatusBadge } from "@/components/public/cards";
import { EmptyState, PageHeader, SectionHeading } from "@/components/public/page-parts";
import { formatDateTime } from "@/lib/format";
import { getPublicCollaborationArea } from "@/lib/queries/public";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/collaborate/[area]">) {
  const area = await getPublicCollaborationArea((await params).area);
  if (!area) notFound();
  return pageMetadata({
    title: `${area.name} collaborations`,
    description: `Current research and collaboration opportunities in ${area.name}.`,
    path: `/collaborate/${area.slug}`,
  });
}

export default async function CollaborationAreaPage({ params }: PageProps<"/collaborate/[area]">) {
  const area = await getPublicCollaborationArea((await params).area);
  if (!area) notFound();

  return (
    <>
      <PageHeader
        title={`${area.name} opportunities`}
        intro={area.summary}
        crumbs={[{ label: "Collaborate", href: "/collaborate" }, { label: area.name }]}
      />
      <div className="shell py-12 sm:py-16">
        <SectionHeading title="Research projects" />
        {area.recruitmentProjects.length ? (
          <ul className="grid gap-5">
            {area.recruitmentProjects.map((project) => {
              const isClosed = project.status === "RECRUITING" && Boolean(project.recruitmentClosesAt && project.recruitmentClosesAt <= new Date());
              const status = isClosed ? "CLOSED" : project.status;
              const openPositions = status === "RECRUITING" ? project.positions.length : 0;
              return (
                <li key={project.slug} className="group relative overflow-hidden rounded-2xl border bg-card p-6 shadow-card transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-0.5 hover:border-royal/40 hover:shadow-pop motion-reduce:transition-none sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <RecruitmentStatusBadge status={status} />
                    <span className="text-sm font-medium text-muted-foreground">
                      {openPositions} open {openPositions === 1 ? "position" : "positions"}
                    </span>
                  </div>
                  <h2 className="mt-4 text-xl font-semibold leading-snug">
                    <Link href={`/collaborate/${area.slug}/${project.slug}`} className="after:absolute after:inset-0 group-hover:text-primary">{project.title}</Link>
                  </h2>
                  {project.highlightTasks && (
                    <p className="mt-3 line-clamp-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                      <span className="font-medium text-foreground">Highlights: </span>{project.highlightTasks}
                    </p>
                  )}
                  {project.requiredSkills && <p className="mt-2 line-clamp-1 text-sm text-muted-foreground"><span className="font-medium text-foreground">Skills: </span>{project.requiredSkills}</p>}
                  {project.recruitmentClosesAt && <p className="mt-4 text-sm text-muted-foreground">Recruitment closes {formatDateTime(project.recruitmentClosesAt, false)}</p>}
                  <ArrowUpRight className="absolute bottom-7 right-7 size-5 text-muted-foreground transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary motion-reduce:transition-none" aria-hidden />
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState icon={Lightbulb} title="No opportunities listed yet">
            The team has not published an open project in this area. Check back later.
          </EmptyState>
        )}
      </div>
    </>
  );
}
