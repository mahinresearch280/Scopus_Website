import { BookOpen } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProjectStatusBadge } from "@/components/public/cards";
import { EmptyState, PageHeader, RichText, SectionHeading } from "@/components/public/page-parts";
import { PublicationRow } from "@/components/public/publication-card";
import { ResearchVideoGallery } from "@/components/public/research-video-gallery";
import { formatDateTime } from "@/lib/format";
import { getPublicArea } from "@/lib/queries/public";
import { pageMetadata } from "@/lib/seo";
import { fileUrl } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/research/[slug]">) {
  const area = await getPublicArea((await params).slug);
  if (!area) notFound();
  return pageMetadata({ title: area.name, description: area.summary, path: `/research/${area.slug}`, imageId: area.coverId });
}

export default async function AreaPage({ params }: PageProps<"/research/[slug]">) {
  const area = await getPublicArea((await params).slug);
  if (!area) notFound();
  const cover = fileUrl(area.coverId);
  const total = area._count.publications;
  const videos = [...area.researchVideos, ...area.projects.flatMap((project) => project.researchVideos)];

  return (
    <>
      <PageHeader title={area.name} intro={area.summary} crumbs={[{ label: "Research areas", href: "/research" }, { label: area.name }]}>
        <p className="mt-5 text-sm text-muted-foreground">Added {formatDateTime(area.createdAt, false)}</p>
      </PageHeader>
      <div className="shell grid gap-16 py-12 sm:py-16">
        {cover && <div className="relative aspect-[21/8] overflow-hidden rounded-xl border bg-muted"><Image src={cover} alt="" fill priority sizes="(min-width: 1216px) 72rem, 100vw" className="object-cover" /></div>}
        {area.description && <RichText html={area.description} className="max-w-3xl text-lg" />}
        {videos.length > 0 && <section><SectionHeading title="Research videos" /><ResearchVideoGallery videos={videos} /></section>}
        <section>
          <SectionHeading title="Publications" href={total > area.publications.length ? `/publications?area=${area.slug}` : undefined} linkLabel={`View all ${total}`} />
          {total ? (
            <div className="divide-y rounded-xl border bg-card shadow-card">{area.publications.map((p) => <PublicationRow key={p.id} publication={p} />)}</div>
          ) : (
            <EmptyState icon={BookOpen} title="No publications in this area yet">Published papers in {area.name} will be listed here.</EmptyState>
          )}
        </section>
        {area.projects.length > 0 && (
          <section>
            <SectionHeading title="Projects" />
            <ul className="divide-y border-y">
              {area.projects.map((p) => (
                <li key={p.slug} className="relative grid gap-1.5 py-5">
                  <div className="flex flex-wrap items-center gap-3"><h3 className="text-lg font-semibold"><Link href={`/projects/${p.slug}`} className="after:absolute after:inset-0 hover:text-primary">{p.title}</Link></h3><ProjectStatusBadge status={p.status} /></div>
                  <p className="max-w-3xl text-muted-foreground">{p.summary}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
