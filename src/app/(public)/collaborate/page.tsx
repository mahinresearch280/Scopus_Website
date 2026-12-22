import { ArrowRight, BookOpenText, CircleDollarSign, GraduationCap, Lightbulb, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { AreaIcon } from "@/components/public/area-icon";
import { PageHeader, SectionHeading } from "@/components/public/page-parts";
import { buttonVariants } from "@/components/ui/button";
import { getCollaborationAreas } from "@/lib/queries/public";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const generateMetadata = () => pageMetadata({
  title: "Collaborate",
  description: "Explore research, student, and applied collaboration with SCOPUS Innovation and AI Research Lab.",
  path: "/collaborate",
});

const pathways = [
  { icon: BookOpenText, title: "Joint research", text: "Bring a research question, method, or domain challenge. We can discuss scope, complementary expertise, and responsible ways to evaluate results." },
  { icon: GraduationCap, title: "Student projects", text: "Students and supervisors can propose a focused project, reading collaboration, or research contribution. Participation depends on fit and available supervision." },
  { icon: Lightbulb, title: "Applied AI projects", text: "Organizations can describe a practical problem and the data or constraints involved. A first discussion helps assess feasibility before any commitment." },
  { icon: ShieldCheck, title: "Responsible research", text: "Before sharing sensitive data, agree on consent, ethics review, privacy, ownership, and publication expectations with the relevant institutions." },
];

const steps = [
  ["Share the idea", "Send a short description of the question, problem, or opportunity."],
  ["Check fit and scope", "Discuss goals, participants, timeline, resources, and what success would mean."],
  ["Agree before work starts", "Document roles, data access, ethics, intellectual property, and publication plans."],
];

export default async function CollaboratePage() {
  const areas = await getCollaborationAreas();

  return (
    <>
      <PageHeader title="Let's work on meaningful research" intro="Explore current research areas and opportunities, or start a conversation about responsible AI and real-world research." />
      <div className="shell py-12 sm:py-16">
        <section>
          <SectionHeading title="Explore research areas" />
          {areas.length ? (
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {areas.map((area) => (
                <li key={area.id} className="group relative overflow-hidden rounded-2xl border bg-card p-6 shadow-card transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-royal/40 hover:shadow-pop motion-reduce:transition-none">
                  <span className="grid size-12 place-items-center rounded-xl bg-accent text-primary transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none">
                    <AreaIcon name={area.icon} className="size-6" />
                  </span>
                  <h2 className="mt-5 font-semibold leading-snug">{area.name}</h2>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{area.summary}</p>
                  <div className="mt-5 flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium text-primary">{area.openPositions} open {area.openPositions === 1 ? "position" : "positions"}</span>
                    <ArrowRight className="size-4 text-muted-foreground transition-transform duration-200 group-hover:translate-x-1 group-hover:text-primary motion-reduce:transition-none" aria-hidden />
                  </div>
                  <Link href={`/collaborate/${area.slug}`} className="after:absolute after:inset-0" aria-label={`Explore ${area.name} collaboration opportunities`} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border bg-card p-6 text-muted-foreground">Research areas are being prepared. Please check back soon.</p>
          )}
        </section>

        <section>
          <SectionHeading title="Ways to collaborate" />
          <div className="grid gap-5 sm:grid-cols-2">
            {pathways.map(({ icon: Icon, title, text }) => (
              <article key={title} className="group rounded-2xl border bg-card p-6 shadow-card transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1 hover:border-royal/40 hover:shadow-pop motion-reduce:transition-none">
                <span className="grid size-11 place-items-center rounded-xl bg-accent text-primary transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"><Icon className="size-5" aria-hidden /></span>
                <h2 className="mt-5 text-lg font-semibold">{title}</h2>
                <p className="mt-2 leading-relaxed text-muted-foreground">{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-12 grid gap-6 rounded-2xl border border-primary/20 bg-accent/40 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="flex items-start gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-card text-primary shadow-card">
              <CircleDollarSign className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-primary">PUBLICATION SUPPORT</p>
              <h2 className="mt-2 text-xl font-semibold">Interested in supporting an open-access research APC?</h2>
              <p className="mt-2 max-w-3xl leading-relaxed text-muted-foreground">
                Contact us to discuss a specific article processing charge. We do not collect payments on this website; any charge and payment arrangement must first be verified with the publisher. APC support does not buy authorship or guarantee publication or acceptance.
              </p>
            </div>
          </div>
          <Link href="/contact?subject=APC%20support" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "gap-2 justify-self-start lg:justify-self-end")}>
            Ask about APC support <ArrowRight className="size-4" aria-hidden />
          </Link>
        </section>

        <section className="mt-16">
          <SectionHeading title="A clear, responsible process" />
          <ol className="grid gap-px overflow-hidden rounded-2xl border bg-border md:grid-cols-3">
            {steps.map(([title, text], index) => (
              <li key={title} className="bg-card p-6 sm:p-8">
                <p className="text-sm font-semibold tracking-[0.14em] text-primary">STEP 0{index + 1}</p>
                <h2 className="mt-3 text-lg font-semibold">{title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-16 grid gap-8 rounded-3xl bg-navy p-7 text-white shadow-pop sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-cyan">START A CONVERSATION</p>
            <h2 className="mt-3 max-w-2xl text-2xl font-semibold sm:text-3xl">Have a research idea or collaboration proposal?</h2>
            <p className="mt-3 max-w-2xl leading-relaxed text-white/75">Tell us the goal, who is involved, and any timeline or data considerations. Please do not send confidential or identifiable data in the first message.</p>
          </div>
          <Link href="/contact?subject=Research%20collaboration" className={cn(buttonVariants({ size: "lg" }), "gap-2 justify-self-start lg:justify-self-end")}>
            Contact the lab <ArrowRight className="size-4" aria-hidden />
          </Link>
        </section>
      </div>
    </>
  );
}
