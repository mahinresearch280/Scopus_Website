import { FlaskConical, Search } from "lucide-react";
import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { AreaIcon } from "@/components/public/area-icon";
import { EmptyState, PageHeader } from "@/components/public/page-parts";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import { getResearchAreas, param } from "@/lib/queries/public";
import { pageMetadata } from "@/lib/seo";
import { fileUrl } from "@/lib/utils";

export const generateMetadata = () => pageMetadata({ title: "Research Areas", description: "The fields the laboratory works in, with related publications and projects.", path: "/research" });

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default async function ResearchPage({ searchParams }: PageProps<"/research">) {
  const sp = await searchParams;
  const q = param(sp, "q").slice(0, 100);
  const withPapers = param(sp, "with") === "publications";
  const areas = (await getResearchAreas(q)).filter((a) => !withPapers || a._count.publications > 0);
  const filtered = Boolean(q || withPapers);

  return (
    <>
      <PageHeader title="Research areas" intro="The fields we work in. Open an area to see its publications and projects." />
      <div className="shell py-12 sm:py-16">
        <Form action="/research" role="search" className="mb-10 flex flex-col gap-3 sm:max-w-2xl sm:flex-row">
          <Input name="q" type="search" defaultValue={q} placeholder="Search research areas" aria-label="Search research areas" className="sm:flex-1" />
          <NativeSelect name="with" defaultValue={withPapers ? "publications" : ""} aria-label="Filter" className="sm:w-52">
            <option value="">All areas</option><option value="publications">With publications</option>
          </NativeSelect>
          <Button type="submit"><Search />Search</Button>
        </Form>
        {areas.length ? (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {areas.map((a) => {
              const cover = fileUrl(a.coverId);
              return (
                <li key={a.id} className="relative flex flex-col overflow-hidden rounded-xl border bg-card shadow-card transition-colors focus-within:border-royal/45 hover:border-royal/45">
                  {cover && <div className="relative aspect-[16/8] border-b bg-muted"><Image src={cover} alt="" fill sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw" className="object-cover" /></div>}
                  <div className="flex flex-1 flex-col p-6">
                    <AreaIcon name={a.icon} className="size-7 text-primary" />
                    <h2 className="mt-4 text-lg font-semibold"><Link href={`/research/${a.slug}`} className="after:absolute after:inset-0">{a.name}</Link></h2>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{a.summary}</p>
                    <p className="mt-auto flex gap-5 pt-5 text-sm text-muted-foreground">
                      <span>{count(a._count.publications, "publication", "publications")}</span><span>{count(a._count.projects, "project", "projects")}</span>
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : filtered ? (
          <EmptyState icon={Search} title="No areas match this search">
            <p>Try a different word, or see every area.</p>
            <Link href="/research" className={`${buttonVariants({ variant: "outline", size: "sm" })} mt-4`}>Show all areas</Link>
          </EmptyState>
        ) : (
          <EmptyState icon={FlaskConical} title="No research areas yet">Areas will appear here once the lab publishes them.</EmptyState>
        )}
      </div>
    </>
  );
}
