import { BookOpen, Search } from "lucide-react";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/public/page-parts";
import { Pagination } from "@/components/public/pagination";
import { PublicationRow } from "@/components/public/publication-card";
import { PublicationFilters } from "@/components/publications/publication-filters";
import { buttonVariants } from "@/components/ui/button";
import { PUBLICATION_TYPE_LABELS } from "@/lib/format";
import { getPublicationFilterOptions, parsePublicationFilters, PUBLICATIONS_PER_PAGE, searchPublications } from "@/lib/queries/public";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ searchParams }: PageProps<"/publications">) {
  const { page } = parsePublicationFilters(await searchParams);
  return pageMetadata({ title: page > 1 ? `Publications, page ${page}` : "Publications", description: "Search and browse research papers from the laboratory.", path: page > 1 ? `/publications?page=${page}` : "/publications" });
}

export default async function PublicationsPage({ searchParams }: PageProps<"/publications">) {
  const f = parsePublicationFilters(await searchParams);
  const [{ items, total, pages }, options] = await Promise.all([searchPublications(f), getPublicationFilterOptions()]);
  const filtered = Boolean(f.q || f.area || f.year || f.type);
  const libraryEmpty = !filtered && total === 0;
  const from = (f.page - 1) * PUBLICATIONS_PER_PAGE + 1;

  const hrefFor = (page: number) => {
    const q = new URLSearchParams();
    if (f.q) q.set("q", f.q);
    if (f.q && f.in !== "all") q.set("in", f.in);
    if (f.area) q.set("area", f.area);
    if (f.year) q.set("year", String(f.year));
    if (f.type) q.set("type", f.type);
    if (f.sort !== "newest") q.set("sort", f.sort);
    if (page > 1) q.set("page", String(page));
    return q.size ? `/publications?${q}` : "/publications";
  };

  return (
    <>
      <PageHeader title="Publications" intro="Papers, articles and reports from the laboratory." />
      <div className="shell py-10 sm:py-14">
        {libraryEmpty ? (
          <EmptyState icon={BookOpen} title="No publications yet">Papers will appear here as soon as the lab publishes them.</EmptyState>
        ) : (
          <>
            <PublicationFilters
              values={{ q: f.q, in: f.in, area: f.area, year: f.year ? String(f.year) : "", type: f.type ?? "", sort: f.sort }}
              areas={options.areas} years={options.years} types={options.types.map((value) => ({ value, label: PUBLICATION_TYPE_LABELS[value] }))}
            />
            <p className="mb-4 mt-8 text-sm text-muted-foreground" role="status">
              {items.length ? (pages > 1 ? `Showing ${from} to ${from + items.length - 1} of ${total} publications` : `${total} ${total === 1 ? "publication" : "publications"}`) : "No results"}
            </p>
            {items.length ? (
              <div className="divide-y rounded-xl border bg-card shadow-card">{items.map((p) => <PublicationRow key={p.id} publication={p} />)}</div>
            ) : (
              <EmptyState icon={Search} title="No publications match">
                <p>Check the spelling, search all fields, or remove a filter.</p>
                <Link href="/publications" className={`${buttonVariants({ variant: "outline", size: "sm" })} mt-4`}>Show all publications</Link>
              </EmptyState>
            )}
            <div className="mt-8"><Pagination page={f.page} pages={pages} hrefFor={hrefFor} /></div>
          </>
        )}
      </div>
    </>
  );
}
