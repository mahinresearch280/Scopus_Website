import Image from "next/image";
import Link from "next/link";
import { PageHeader, RichText } from "@/components/public/page-parts";
import { MemberCard } from "@/components/public/cards";
import { getTeam } from "@/lib/queries/public";
import { pageMetadata } from "@/lib/seo";
import { getSettings } from "@/lib/settings";
import { fileUrl, lines } from "@/lib/utils";

export const generateMetadata = () => pageMetadata({ title: "About", path: "/about" });

export default async function AboutPage() {
  const [s, team] = await Promise.all([getSettings(), getTeam()]);
  const image = fileUrl(s.aboutImageId);
  const objectives = lines(s.aboutObjectives);
  const sections = [
    { id: "philosophy", title: "Research philosophy", html: s.aboutPhilosophy },
    { id: "innovation", title: "Our approach to innovation", html: s.aboutInnovation },
  ].filter((x) => x.html);

  return (
    <>
      <PageHeader title={`About ${s.labName}`} />
      <div className="shell py-14 sm:py-20">
        {s.aboutIntro && (
          <section className={image ? "grid items-center gap-10 lg:grid-cols-2" : "max-w-3xl"}>
            <div>
              <h2 className="mb-5 text-2xl font-semibold sm:text-3xl">About the laboratory</h2>
              <RichText html={s.aboutIntro} className="text-lg" />
            </div>
            {image && <div className="relative aspect-[4/3] overflow-hidden rounded-xl border bg-muted"><Image src={image} alt={`Inside ${s.labName}`} fill priority sizes="(min-width: 1024px) 36rem, 100vw" className="object-cover" /></div>}
          </section>
        )}

        {(s.aboutMission || s.aboutVision) && (
          <div className="mt-16 grid overflow-hidden rounded-xl bg-navy text-white md:grid-cols-2">
            {[["Mission", s.aboutMission], ["Vision", s.aboutVision]].filter(([, html]) => html).map(([title, html]) => (
              <section key={title} className="border-white/12 p-8 not-first:border-t sm:p-10 md:not-first:border-l md:not-first:border-t-0">
                <h2 className="mb-4 text-2xl font-semibold">{title}</h2>
                <RichText html={html} className="text-lg [--tw-prose-body:rgb(255_255_255/.85)] [--tw-prose-bold:#fff] [--tw-prose-links:#fff]" />
              </section>
            ))}
          </div>
        )}

        {sections.length > 0 && (
          <div className="mt-16 grid gap-x-14 gap-y-10 md:grid-cols-2">
            {sections.map((x) => <section key={x.id}><h2 className="mb-4 text-2xl font-semibold">{x.title}</h2><RichText html={x.html} /></section>)}
          </div>
        )}

        {objectives.length > 0 && (
          <section className="mt-16">
            <h2 className="mb-6 text-2xl font-semibold sm:text-3xl">Research objectives</h2>
            <ul className="grid gap-x-14 border-t md:grid-cols-2">{objectives.map((o) => <li key={o} className="border-b py-4 leading-relaxed">{o}</li>)}</ul>
          </section>
        )}

        {team.length > 0 && (
          <section className="mt-20">
            <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4">
              <h2 className="text-2xl font-semibold sm:text-3xl">Organizational leadership</h2>
              <Link href="/team" className="text-sm font-medium text-primary hover:underline">Meet the full team</Link>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{team.slice(0, 3).map((m) => <MemberCard key={m.id} member={m} />)}</div>
          </section>
        )}
      </div>
    </>
  );
}
