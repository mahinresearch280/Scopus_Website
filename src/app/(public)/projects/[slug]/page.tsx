import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Portrait, projectDates, ProjectStatusBadge } from "@/components/public/cards";
import { PageHeader, RichText, SectionHeading } from "@/components/public/page-parts";
import { PublicationRow } from "@/components/public/publication-card";
import { ProjectMaterials } from "@/components/public/project-materials";
import { ResearchVideoGallery } from "@/components/public/research-video-gallery";
import { formatDate } from "@/lib/format";
import { getPublicProject } from "@/lib/queries/public";
import { pageMetadata } from "@/lib/seo";
import { fileUrl, lines } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">) {
  const p = await getPublicProject((await params).slug);
  if (!p) notFound();
  return pageMetadata({ title: p.title, description: p.summary, path: `/projects/${p.slug}`, imageId: p.coverId });
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const p = await getPublicProject((await params).slug);
  if (!p) notFound();
  const cover = fileUrl(p.coverId);
  const objectives = lines(p.objectives);
  const dates = projectDates(p);

  return (
    <>
      <PageHeader title={p.title} intro={p.summary} crumbs={[{ label: "Projects", href: "/projects" }, { label: p.title }]}>
        <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-muted-foreground"><ProjectStatusBadge status={p.status} />{dates}</div>
      </PageHeader>
      <div className="shell grid gap-14 py-12 sm:py-16">
        {cover && <div className="relative aspect-[21/8] overflow-hidden rounded-xl border bg-muted"><Image src={cover} alt="" fill priority sizes="(min-width: 1216px) 72rem, 100vw" className="object-cover" /></div>}
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="grid min-w-0 content-start gap-10">
            {p.description && <section><h2 className="mb-4 text-xl font-semibold">About the project</h2><RichText html={p.description} /></section>}
            {objectives.length > 0 && (
              <section><h2 className="mb-4 text-xl font-semibold">Objectives</h2><ul className="grid list-disc gap-2.5 pl-5 leading-relaxed marker:text-primary">{objectives.map((o) => <li key={o} className="pl-1">{o}</li>)}</ul></section>
            )}
          </div>
          <aside className="grid content-start gap-8">
            <dl className="divide-y rounded-xl border bg-card px-5 py-1 text-sm">
              {p.researchArea?.published && <div className="py-3"><dt className="text-[0.8125rem] text-muted-foreground">Research area</dt><dd><Link href={`/research/${p.researchArea.slug}`} className="text-primary hover:underline">{p.researchArea.name}</Link></dd></div>}
              <div className="py-3"><dt className="text-[0.8125rem] text-muted-foreground">Start date</dt><dd>{p.startDate ? formatDate(p.startDate) : "To be announced"}</dd></div>
              <div className="py-3"><dt className="text-[0.8125rem] text-muted-foreground">End date</dt><dd>{p.endDate ? formatDate(p.endDate) : "Open"}</dd></div>
            </dl>
            {p.members.length > 0 && (
              <section>
                <h2 className="mb-4 font-semibold">Team</h2>
                <ul className="grid gap-4">
                  {p.members.map(({ teamMember: m }) => (
                    <li key={m.id} className="flex items-center gap-3">
                      <div className="size-12 overflow-hidden rounded-full"><Portrait name={m.name} photoId={m.photoId} sizes="3rem" /></div>
                      <div><Link href={`/team/${m.slug}`} className="font-medium hover:text-primary">{m.name}</Link><p className="text-sm text-muted-foreground">{m.designation}</p></div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>
        {p.researchVideos.length > 0 && (
          <section><SectionHeading title="Project videos" /><ResearchVideoGallery videos={p.researchVideos} /></section>
        )}
        {p.materials.length > 0 && (
          <section><SectionHeading title="Project materials" /><ProjectMaterials materials={p.materials} /></section>
        )}
        {p.publications.length > 0 && (
          <section><SectionHeading title="Related publications" /><div className="divide-y rounded-xl border bg-card shadow-card">{p.publications.map((x) => <PublicationRow key={x.id} publication={x} />)}</div></section>
        )}
      </div>
    </>
  );
}
