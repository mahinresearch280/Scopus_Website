import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { doiUrl } from "@/lib/citations";
import { formatDate, PUBLICATION_TYPE_LABELS, venueOf } from "@/lib/format";
import type { PublicationCardData } from "@/lib/queries/public";
import { fileUrl, truncate } from "@/lib/utils";

function authorLine(p: PublicationCardData, max = 6) {
  const names = p.authors.map((a) => a.author.name);
  return names.length > max ? `${names.slice(0, max).join(", ")} and ${names.length - max} more` : names.join(", ");
}

function Doi({ doi }: { doi: string }) {
  return <a href={doiUrl(doi)} target="_blank" rel="noopener noreferrer" className="break-all text-primary underline-offset-4 hover:underline">doi.org/{doi}</a>;
}

/** Compact card for the homepage and related lists. */
export function PublicationCard({ publication: p }: { publication: PublicationCardData }) {
  const cover = fileUrl(p.coverId);
  const venue = venueOf(p);
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border bg-card shadow-card transition-colors hover:border-royal/45">
      {cover && (
        <div className="relative aspect-[16/8] border-b bg-muted">
          <Image src={cover} alt="" fill sizes="(min-width: 1024px) 24rem, (min-width: 768px) 50vw, 100vw" className="object-cover" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-6">
        <p className="text-sm text-muted-foreground">{p.publicationDate ? formatDate(p.publicationDate) : p.publicationYear}</p>
        <h3 className="mt-2 text-lg font-semibold leading-snug">
          <Link href={`/publications/${p.slug}`} className="hover:text-primary">{p.title}</Link>
        </h3>
        <p className="mt-2 text-sm">{authorLine(p, 4)}</p>
        {venue && <p className="mt-1 text-sm italic text-muted-foreground">{venue}</p>}
        <p className="mt-4 line-clamp-4 text-sm leading-relaxed text-muted-foreground">{truncate(p.abstract, 280)}</p>
        {p.doi && <p className="mt-3 text-sm"><Doi doi={p.doi} /></p>}
        <div className="mt-auto flex flex-col items-start gap-4 pt-6">
          <div className="flex flex-wrap gap-1.5">{p.areas.slice(0, 2).map((a) => <Badge key={a.id} variant="info">{a.name}</Badge>)}</div>
          <Link href={`/publications/${p.slug}`} aria-label={`View details of ${p.title}`} className={buttonVariants({ variant: "outline", size: "sm" })}>View details</Link>
        </div>
      </div>
    </article>
  );
}

/** Catalogue entry for the publication library, with the year in the margin. */
export function PublicationRow({ publication: p }: { publication: PublicationCardData }) {
  const cover = fileUrl(p.coverId);
  const venue = venueOf(p);
  return (
    <article className="grid gap-x-8 gap-y-3 px-5 py-7 sm:px-7 md:grid-cols-[4rem_minmax(0,1fr)_auto]">
      <p className="text-lg font-semibold tabular-nums text-primary">{p.publicationYear}</p>
      <div>
        <h2 className="text-lg font-semibold leading-snug">
          <Link href={`/publications/${p.slug}`} className="hover:text-primary">{p.title}</Link>
        </h2>
        <p className="mt-1.5 text-sm">{authorLine(p)}</p>
        {venue && <p className="mt-0.5 text-sm italic text-muted-foreground">{venue}</p>}
        <p className="mt-3 line-clamp-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">{truncate(p.abstract, 420)}</p>
        {p.doi && <p className="mt-2.5 text-sm"><Doi doi={p.doi} /></p>}
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <Badge>{PUBLICATION_TYPE_LABELS[p.type]}</Badge>
          {p.areas.map((a) => <Link key={a.id} href={`/research/${a.slug}`}><Badge variant="info" className="hover:underline">{a.name}</Badge></Link>)}
        </div>
      </div>
      {cover && (
        <div className="relative hidden aspect-[3/4] w-24 overflow-hidden rounded-md border bg-muted md:block">
          <Image src={cover} alt="" fill sizes="6rem" className="object-cover" />
        </div>
      )}
    </article>
  );
}
