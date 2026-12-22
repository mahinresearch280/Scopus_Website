import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { AnnouncementLine, Portrait } from "@/components/public/cards";
import { AreaIcon } from "@/components/public/area-icon";
import { SectionHeading } from "@/components/public/page-parts";
import { PublicationCard } from "@/components/public/publication-card";
import { ResearchMap } from "@/components/public/research-map";
import { ScrollReveal } from "@/components/public/scroll-reveal";
import { buttonVariants } from "@/components/ui/button";
import { env } from "@/lib/env";
import { getFeaturedPublications, getHomepageLeaders, getLatestAnnouncements, getPublicAreaCards, getResearchMap, getSiteStats } from "@/lib/queries/public";
import { jsonLd, pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { SOCIAL_LINKS } from "@/lib/settings-schema";
import { cn } from "@/lib/utils";

export const generateMetadata = () => pageMetadata({ path: "/" });

export default async function HomePage() {
  const [s, stats, papers, areas, map, leaders, news] = await Promise.all([
    getSettings(), getSiteStats(), getFeaturedPublications(), getPublicAreaCards(), getResearchMap(), getHomepageLeaders(), getLatestAnnouncements(),
  ]);
  const figures = [
    { label: "Publications", value: stats.publications },
    { label: "Research projects", value: stats.projects },
    { label: "Research areas", value: stats.areas },
    { label: "Team members", value: stats.members },
  ].filter(({ value }) => value > 0);
  const figureGrid = figures.length === 1 ? "grid-cols-1" : figures.length === 2 ? "grid-cols-2" : figures.length === 3 ? "grid-cols-2 lg:grid-cols-3" : "grid-cols-2 lg:grid-cols-4";
  const organisation = {
    "@context": "https://schema.org", "@type": "ResearchOrganization", name: s.labName, url: env().SITE_URL, description: s.labDescription || undefined,
    email: s.contactEmail || undefined, sameAs: SOCIAL_LINKS.map((k) => s[k]).filter(Boolean),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(organisation) }} />
      <section className="relative isolate overflow-hidden bg-navy text-white">
        <div className="hero-atmosphere absolute inset-0" aria-hidden />
        <div className="shell relative grid items-center gap-x-10 gap-y-12 py-14 sm:py-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] lg:py-20">
          <div className="max-w-2xl">
            <p className="hero-enter inline-flex items-center gap-2 rounded-full border border-cyan/30 bg-cyan/10 px-3 py-1.5 text-xs font-semibold tracking-[0.16em] text-cyan">
              <span className="size-1.5 rounded-full bg-cyan motion-safe:animate-pulse" aria-hidden />
              SCOPUS · AI RESEARCH LAB
            </p>
            <h1 className="hero-enter hero-enter-delay-1 mt-6 text-4xl font-semibold leading-[1.08] tracking-[-0.04em] sm:text-5xl xl:text-[3.75rem]">{s.heroHeading}</h1>
            <p className="hero-enter hero-enter-delay-2 mt-6 max-w-xl text-lg leading-relaxed text-white/75">{s.heroText}</p>
            <div className="hero-enter hero-enter-delay-3 mt-8 flex flex-wrap gap-3">
              <Link href="/collaborate" className={cn(buttonVariants({ size: "lg" }), "gap-2 focus-visible:outline-white")}>
                Collaborate <ArrowRight className="size-4" aria-hidden />
              </Link>
              <Link href="/publications" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "border-white/25 bg-white/5 text-white hover:border-white/50 hover:bg-white/10 focus-visible:outline-white")}>
                Explore our research
              </Link>
            </div>
          </div>
          <div className="hero-enter hero-enter-delay-2 hidden md:block">
            <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-4 shadow-pop backdrop-blur-sm sm:p-6">
              <div className="mb-2 flex items-center justify-between gap-4 px-1 text-xs font-medium text-white/65">
                <span>Research network</span>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/10 px-2.5 py-1">
                  <span className="size-1.5 rounded-full bg-cyan" aria-hidden />
                  {areas.length} active areas
                </span>
              </div>
              <ResearchMap {...map} />
            </div>
          </div>
        </div>
      </section>

      {figures.length > 0 && (
        <ScrollReveal label="The lab in numbers" className="relative z-10 -mt-5 pb-3">
          <dl className={cn("shell grid overflow-hidden rounded-2xl border bg-border shadow-pop", figureGrid, figures.length > 1 && "gap-px")}>
            {figures.map(({ label, value }) => (
              <div key={label} className="flex min-h-28 flex-col-reverse justify-between gap-2 bg-card p-5 sm:p-6">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="text-3xl font-semibold tracking-tight tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </ScrollReveal>
      )}

      {papers.length > 0 && (
        <ScrollReveal className="shell py-16 sm:py-24">
          <SectionHeading title="Featured research" href="/publications" linkLabel="View all publications" />
          <div className={cn("grid gap-6 md:grid-cols-2", papers.length > 2 && "lg:grid-cols-3")}>{papers.map((p) => <PublicationCard key={p.id} publication={p} />)}</div>
        </ScrollReveal>
      )}

      {areas.length > 0 && (
        <ScrollReveal className="border-y bg-card">
          <div className="shell py-16 sm:py-24">
            <SectionHeading title="Research areas" href="/research" linkLabel="Explore all areas" />
            <ul className="grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2 lg:grid-cols-4">
              {areas.slice(0, 8).map((a) => (
                <li key={a.id} className="group relative bg-card p-6 transition duration-300 hover:bg-accent hover:shadow-card">
                  <AreaIcon name={a.icon} className="size-7 text-primary transition-transform duration-200 group-hover:scale-110" />
                  <h3 className="mt-5 font-semibold"><Link href={`/research/${a.slug}`} className="after:absolute after:inset-0">{a.name}</Link></h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{a.summary}</p>
                </li>
              ))}
            </ul>
          </div>
        </ScrollReveal>
      )}

      {leaders.length > 0 && (
        <ScrollReveal className="shell py-16 sm:py-24">
          <SectionHeading title="Our team" href="/team" linkLabel="View full profiles" />
          <div className="grid gap-4 sm:grid-cols-2">
            {leaders.map((leader) => (
              <article key={`${leader.slug}-${leader.role}`} className="overflow-hidden rounded-xl border bg-card shadow-card">
                <Portrait name={leader.name} photoId={leader.photoId} sizes="(min-width: 640px) 50vw, 100vw" className="aspect-[16/8] max-h-72" />
                <div className="p-5 sm:p-6">
                  <p className="text-sm font-medium text-primary">{leader.role}</p>
                  <h3 className="mt-1 text-lg font-semibold">
                    <Link href={`/team/${leader.slug}`} className="hover:text-primary">{leader.name}</Link>
                  </h3>
                  <p className="mt-0.5 text-sm font-medium text-muted-foreground">{leader.designation}</p>
                  {leader.affiliation && <p className="mt-1 text-sm text-muted-foreground">{leader.affiliation}</p>}
                  {leader.biography && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{leader.biography}</p>}
                  {leader.researchInterests && <p className="mt-3 line-clamp-2 text-sm"><span className="font-medium">Research interests: </span>{leader.researchInterests}</p>}
                </div>
              </article>
            ))}
          </div>
        </ScrollReveal>
      )}

      <ScrollReveal className="collaboration-band border-y bg-card">
        <div className="shell grid gap-6 py-14 sm:py-18 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-primary">COLLABORATION</p>
            <h2 className="mt-3 max-w-2xl text-2xl font-semibold sm:text-3xl">Have a research question worth exploring together?</h2>
            <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">Start with a short, non-confidential outline. We can discuss research fit, scope, and responsible next steps.</p>
          </div>
          <Link href="/collaborate" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "gap-2 justify-self-start md:justify-self-end")}>
            Explore collaboration <ArrowUpRight className="size-4" aria-hidden />
          </Link>
        </div>
      </ScrollReveal>

      {news.length > 0 && (
        <ScrollReveal className="border-t bg-card">
          <div className="shell py-16 sm:py-24">
            <SectionHeading title="Latest announcements" href="/announcements" linkLabel="All announcements" />
            <div className="divide-y border-y">{news.map((a) => <AnnouncementLine key={a.id} announcement={a} />)}</div>
          </div>
        </ScrollReveal>
      )}
    </>
  );
}
