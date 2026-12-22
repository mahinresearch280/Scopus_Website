import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Mail } from "lucide-react";
import { Portrait, ProjectStatusBadge } from "@/components/public/cards";
import { Breadcrumbs, SectionHeading } from "@/components/public/page-parts";
import { PublicationRow } from "@/components/public/publication-card";
import { SocialLinks } from "@/components/public/social-links";
import { env } from "@/lib/env";
import { getTeamMember } from "@/lib/queries/public";
import { jsonLd, pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { parseProfileLinks } from "@/lib/team";
import { lines } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/team/[slug]">) {
  const m = await getTeamMember((await params).slug);
  if (!m) notFound();
  const { labName } = await getSettings();
  return pageMetadata({ title: m.name, description: m.biography || `${m.name}, ${m.designation} at ${labName}.`, path: `/team/${m.slug}`, imageId: m.photoId });
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return <section><h2 className="mb-3 text-xl font-semibold">{title}</h2>{children}</section>;
}
const Items = ({ text }: { text: string }) => <ul className="grid list-disc gap-1.5 pl-5 leading-relaxed marker:text-primary">{lines(text).map((l) => <li key={l} className="pl-1">{l}</li>)}</ul>;

export default async function MemberPage({ params }: PageProps<"/team/[slug]">) {
  const m = await getTeamMember((await params).slug);
  if (!m) notFound();
  const s = await getSettings();
  const papers = m.author?.publications.map((x) => x.publication) ?? [];
  const links = [
    { label: "LinkedIn", href: m.linkedinUrl }, { label: "Google Scholar", href: m.scholarUrl },
    { label: "ORCID", href: m.orcidUrl }, { label: "Personal website", href: m.websiteUrl },
    ...parseProfileLinks(m.profileLinks).map(({ label, url }) => ({ label, href: url })),
  ].filter((link): link is { label: string; href: string } => Boolean(link.href));
  const hasProfile = m.biography || m.academicInterests || m.researchInterests || m.qualifications;
  const person = {
    "@context": "https://schema.org", "@type": "Person", name: m.name, jobTitle: m.designation, url: `${env().SITE_URL}/team/${m.slug}`,
    description: m.biography ?? undefined, worksFor: { "@type": "ResearchOrganization", name: s.labName }, sameAs: links.map((link) => link.href),
  };

  return (
    <div className="shell py-8 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(person) }} />
      <Breadcrumbs items={[{ label: "Team", href: "/team" }, { label: m.name }]} />
      <div className="mt-8 grid gap-10 md:grid-cols-[16rem_minmax(0,1fr)] lg:gap-14">
        <div>
          <div className="max-w-64 overflow-hidden rounded-xl border"><Portrait name={m.name} photoId={m.photoId} sizes="16rem" /></div>
          {m.email && <a href={`mailto:${m.email}`} className="mt-6 inline-flex items-center gap-2 break-all text-sm font-medium text-primary hover:underline"><Mail className="size-4 shrink-0" aria-hidden />{m.email}</a>}
          <SocialLinks links={links} className={m.email ? "mt-4" : "mt-6"} />
        </div>
        <div className="grid content-start gap-10">
          <header>
            <h1 className="text-3xl font-semibold sm:text-4xl">{m.name}</h1>
            <p className="mt-2 text-lg font-medium text-primary">{m.designation}</p>
            <p className="mt-1 text-muted-foreground">{m.affiliation || s.labName}</p>
          </header>
          {m.biography && <Block title="Biography"><p className="max-w-3xl whitespace-pre-line leading-relaxed">{m.biography}</p></Block>}
          {m.researchInterests && <Block title="Research interests"><Items text={m.researchInterests} /></Block>}
          {m.academicInterests && <Block title="Academic interests"><Items text={m.academicInterests} /></Block>}
          {m.qualifications && <Block title="Education"><Items text={m.qualifications} /></Block>}
          {!hasProfile && <p className="text-muted-foreground">A full profile has not been added yet.</p>}
        </div>
      </div>
      {m.projects.length > 0 && (
        <section className="mt-16">
          <SectionHeading title="Projects" />
          <ul className="divide-y border-y">{m.projects.map(({ project: p }) => (
            <li key={p.slug} className="relative flex flex-wrap items-center gap-3 py-4"><Link href={`/projects/${p.slug}`} className="font-semibold after:absolute after:inset-0 hover:text-primary">{p.title}</Link><ProjectStatusBadge status={p.status} /></li>
          ))}</ul>
        </section>
      )}
      {papers.length > 0 && (
        <section className="mt-16"><SectionHeading title="Publications" /><div className="divide-y rounded-xl border bg-card shadow-card">{papers.map((p) => <PublicationRow key={p.id} publication={p} />)}</div></section>
      )}
    </div>
  );
}
