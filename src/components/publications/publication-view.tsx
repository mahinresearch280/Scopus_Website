import { Code2, Database, Download, ExternalLink } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { RichText } from "@/components/public/page-parts";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { PublicationType } from "@/generated/prisma/enums";
import { doiUrl } from "@/lib/citations";
import { formatBytes, formatDate, PUBLICATION_TYPE_LABELS, volumeLine } from "@/lib/format";
import { lines } from "@/lib/utils";
import { CitationBox } from "./citation-box";

/** Only what is displayed, so the admin form can build it from unsaved values. */
export interface PublicationViewData {
  slug: string;
  title: string;
  type: PublicationType;
  abstract: string;
  description: string | null;
  methodology: string | null;
  findings: string | null;
  references: string | null;
  journalName: string | null;
  conferenceName: string | null;
  publisher: string | null;
  publicationYear: number;
  publicationDate: Date | null;
  volume: string | null;
  issue: string | null;
  pages: string | null;
  doi: string | null;
  isbn: string | null;
  externalUrl: string | null;
  codeUrl: string | null;
  datasetUrl: string | null;
  authors: { affiliation: string | null; author: { id: string; name: string; teamMember: { slug: string } | null } }[];
  areas: { id: string; name: string; slug: string }[];
  keywords: { name: string }[];
  projects: { slug: string; title: string }[];
  pdf: { id: string; size: number } | null;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t pt-8">
      <h2 className="mb-4 text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="py-3">
      <dt className="text-[0.8125rem] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words text-sm">{children}</dd>
    </div>
  );
}

export function PublicationView({ publication: p, children }: { publication: PublicationViewData; children?: ReactNode }) {
  // Number each distinct affiliation once, as journals do.
  const affiliations = [...new Set(p.authors.map((a) => a.affiliation).filter((a): a is string => Boolean(a)))];
  const references = lines(p.references);
  const details = volumeLine(p);
  const external = { target: "_blank", rel: "noopener noreferrer" } as const;

  return (
    <>
      <header className="border-b pb-8">
        <div className="flex flex-wrap gap-1.5">
          <Badge>{PUBLICATION_TYPE_LABELS[p.type]}</Badge>
          {p.areas.map((a) => <Link key={a.id} href={`/research/${a.slug}`}><Badge variant="info" className="hover:underline">{a.name}</Badge></Link>)}
        </div>
        <h1 className="mt-4 max-w-4xl text-3xl font-semibold leading-tight sm:text-4xl">{p.title || "Untitled paper"}</h1>
        {p.authors.length > 0 && (
          <p className="mt-5 text-lg leading-relaxed">
            {p.authors.map(({ author, affiliation }, i) => (
              <span key={author.id}>
                {author.teamMember ? <Link href={`/team/${author.teamMember.slug}`} className="text-primary underline-offset-4 hover:underline">{author.name}</Link> : author.name}
                {affiliation && affiliations.length > 1 && <sup className="ml-0.5 text-xs text-muted-foreground">{affiliations.indexOf(affiliation) + 1}</sup>}
                {i < p.authors.length - 1 && ", "}
              </span>
            ))}
          </p>
        )}
        {affiliations.length > 0 && (
          <ul className="mt-2 grid gap-0.5 text-sm text-muted-foreground" aria-label="Affiliations">
            {affiliations.map((a, i) => <li key={a}>{affiliations.length > 1 && <sup className="mr-1">{i + 1}</sup>}{a}</li>)}
          </ul>
        )}
      </header>

      <div className="mt-8 grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="grid min-w-0 content-start gap-9">
          {p.abstract && (
            <section>
              <h2 className="mb-4 text-xl font-semibold">Abstract</h2>
              <p className="whitespace-pre-line leading-relaxed">{p.abstract}</p>
            </section>
          )}
          {p.keywords.length > 0 && (
            <section>
              <h2 className="mb-3 text-sm font-semibold">Keywords</h2>
              <ul className="flex flex-wrap gap-1.5">
                {p.keywords.map((k) => <li key={k.name}><Link href={`/publications?q=${encodeURIComponent(k.name)}&in=keyword`}><Badge variant="outline" className="hover:border-primary hover:text-primary">{k.name}</Badge></Link></li>)}
              </ul>
            </section>
          )}
          {p.description && <Section title="About this paper"><RichText html={p.description} /></Section>}
          {p.methodology && <Section title="Methodology"><RichText html={p.methodology} /></Section>}
          {p.findings && <Section title="Findings"><RichText html={p.findings} /></Section>}
          <Section title="Cite this paper"><CitationBox publication={{ ...p, authors: p.authors.map((a) => a.author.name) }} /></Section>
          {references.length > 0 && (
            <Section title="References">
              <ol className="grid list-decimal gap-2.5 pl-6 text-sm leading-relaxed marker:text-muted-foreground">{references.map((r, i) => <li key={i} className="break-words pl-1">{r}</li>)}</ol>
            </Section>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="grid gap-2">
            {p.pdf && <a href={`/files/${p.pdf.id}`} className={buttonVariants({ size: "lg" })}><Download />Download PDF ({formatBytes(p.pdf.size)})</a>}
            {p.externalUrl && <a href={p.externalUrl} {...external} className={buttonVariants({ variant: "outline" })}><ExternalLink />View at publisher</a>}
            {p.codeUrl && <a href={p.codeUrl} {...external} className={buttonVariants({ variant: "outline" })}><Code2 />Code repository</a>}
            {p.datasetUrl && <a href={p.datasetUrl} {...external} className={buttonVariants({ variant: "outline" })}><Database />Dataset</a>}
          </div>
          <dl className="mt-4 divide-y rounded-xl border bg-card px-5 py-1">
            <Fact label="Published">{p.publicationDate ? formatDate(p.publicationDate) : p.publicationYear}</Fact>
            {p.journalName && <Fact label="Journal">{p.journalName}</Fact>}
            {p.conferenceName && <Fact label="Conference">{p.conferenceName}</Fact>}
            {details && <Fact label="Volume and pages">{details}</Fact>}
            {p.publisher && <Fact label="Publisher">{p.publisher}</Fact>}
            {p.doi && <Fact label="DOI"><a href={doiUrl(p.doi)} {...external} className="break-all text-primary underline-offset-4 hover:underline">{p.doi}</a></Fact>}
            {p.isbn && <Fact label="ISBN">{p.isbn}</Fact>}
            {p.projects.length > 0 && <Fact label="Project">{p.projects.map((x) => <Link key={x.slug} href={`/projects/${x.slug}`} className="block text-primary underline-offset-4 hover:underline">{x.title}</Link>)}</Fact>}
          </dl>
        </aside>
      </div>
      {children}
    </>
  );
}
