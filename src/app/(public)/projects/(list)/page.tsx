import { FolderKanban } from "lucide-react";
import Link from "next/link";
import { ProjectCard } from "@/components/public/cards";
import { EmptyState, PageHeader } from "@/components/public/page-parts";
import { ProjectStatus } from "@/generated/prisma/enums";
import { PROJECT_STATUS_LABELS } from "@/lib/format";
import { getProjects, param } from "@/lib/queries/public";
import { pageMetadata } from "@/lib/seo";
import { cn, enumValue } from "@/lib/utils";

export const generateMetadata = () => pageMetadata({ title: "Projects", description: "Planned, ongoing and completed research projects.", path: "/projects" });

export default async function ProjectsPage({ searchParams }: PageProps<"/projects">) {
  const status = enumValue(ProjectStatus, param(await searchParams, "status").toUpperCase());
  const projects = await getProjects(status);
  const tabs = [{ value: undefined, label: "All" }, ...Object.values(ProjectStatus).map((value) => ({ value, label: PROJECT_STATUS_LABELS[value] }))];

  return (
    <>
      <PageHeader title="Projects" intro="What the laboratory is planning, working on and has finished." />
      <div className="shell py-10 sm:py-14">
        {(projects.length > 0 || status) && (
          <nav aria-label="Filter by status" className="mb-8 flex flex-wrap gap-2">
            {tabs.map((t) => (
              <Link
                key={t.label} href={t.value ? `/projects?status=${t.value.toLowerCase()}` : "/projects"} aria-current={t.value === status ? "true" : undefined} scroll={false}
                className={cn("rounded-full border px-4 py-1.5 text-sm font-medium transition-colors", t.value === status ? "border-navy bg-navy text-white" : "bg-card text-muted-foreground hover:border-muted-brand hover:text-foreground")}
              >{t.label}</Link>
            ))}
          </nav>
        )}
        {projects.length ? (
          <div className="grid gap-6 md:grid-cols-2">{projects.map((p) => <ProjectCard key={p.id} project={p} />)}</div>
        ) : (
          <EmptyState icon={FolderKanban} title={status ? `No ${PROJECT_STATUS_LABELS[status].toLowerCase()} projects` : "No projects yet"}>
            {status ? "Choose another status to see more." : "Research projects will appear here once they are published."}
          </EmptyState>
        )}
      </div>
    </>
  );
}
