import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/public/page-parts";
import { PublicationCard } from "@/components/public/publication-card";
import { PublicationView } from "@/components/publications/publication-view";
import { doiUrl } from "@/lib/citations";
import { env } from "@/lib/env";
import { getPublicPublication, getRelatedPublications, type PublicationDetailData } from "@/lib/queries/public";
import { jsonLd, pageMetadata } from "@/lib/seo";

/** Highwire tags, which Google Scholar reads to index a paper. */
function scholarTags(p: PublicationDetailData): Record<string, string | string[]> {
  const [first, last] = (p.pages ?? "").split(/\s*[-–—]+\s*/);
  const tags: Record<string, string | string[] | null | undefined> = {
    citation_title: p.title,
    citation_author: p.authors.map((a) => a.author.name),
    citation_publication_date: p.publicationDate ? p.publicationDate.toISOString().slice(0, 10).replace(/-/g, "/") : String(p.publicationYear),
    citation_journal_title: p.journalName,
    citation_conference_title: p.conferenceName,
    citation_publisher: p.publisher,
    citation_volume: p.volume,
    citation_issue: p.issue,
    citation_firstpage: first,
    citation_lastpage: last,
    citation_doi: p.doi,
    citation_isbn: p.isbn,
    citation_pdf_url: p.pdf && `${env().SITE_URL}/files/${p.pdf.id}`,
  };
  return Object.fromEntries(Object.entries(tags).filter((e): e is [string, string | string[]] => Boolean(e[1]?.length)));
}

export async function generateMetadata({ params }: PageProps<"/publications/[slug]">): Promise<Metadata> {
  const p = await getPublicPublication((await params).slug);
  if (!p) notFound();
  const base = await pageMetadata({ title: p.metaTitle || p.title, description: p.metaDescription || p.abstract, path: `/publications/${p.slug}`, imageId: p.coverId, type: "article" });
  return { ...base, keywords: p.keywords.map((k) => k.name), other: scholarTags(p) };
}

export default async function PublicationPage({ params }: PageProps<"/publications/[slug]">) {
  const p = await getPublicPublication((await params).slug);
  if (!p) notFound();
  const related = await getRelatedPublications(p);
  const url = `${env().SITE_URL}/publications/${p.slug}`;
  const article = {
    "@context": "https://schema.org", "@type": "ScholarlyArticle", headline: p.title, name: p.title, abstract: p.abstract, url,
    author: p.authors.map((a) => ({ "@type": "Person", name: a.author.name, affiliation: a.affiliation ? { "@type": "Organization", name: a.affiliation } : undefined })),
    datePublished: p.publicationDate?.toISOString().slice(0, 10) ?? String(p.publicationYear), dateModified: p.updatedAt.toISOString(),
    isPartOf: p.journalName || p.conferenceName ? { "@type": p.journalName ? "Periodical" : "Event", name: p.journalName ?? p.conferenceName } : undefined,
    publisher: p.publisher ? { "@type": "Organization", name: p.publisher } : undefined,
    pagination: p.pages ?? undefined, keywords: p.keywords.map((k) => k.name).join(", ") || undefined,
    sameAs: p.doi ? doiUrl(p.doi) : undefined, identifier: p.doi ? { "@type": "PropertyValue", propertyID: "DOI", value: p.doi } : undefined,
  };

  return (
    <div className="shell py-8 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(article) }} />
      <div className="mb-8"><Breadcrumbs items={[{ label: "Publications", href: "/publications" }, { label: p.title }]} /></div>
      <article>
        <PublicationView publication={p} />
      </article>
      {related.length > 0 && (
        <section className="mt-16 border-t pt-12">
          <h2 className="mb-8 text-2xl font-semibold">Related papers</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{related.map((r) => <PublicationCard key={r.id} publication={r} />)}</div>
        </section>
      )}
    </div>
  );
}
