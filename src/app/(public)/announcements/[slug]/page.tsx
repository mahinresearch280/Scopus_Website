import Image from "next/image";
import { notFound } from "next/navigation";
import { Breadcrumbs, RichText } from "@/components/public/page-parts";
import { Badge } from "@/components/ui/badge";
import { env } from "@/lib/env";
import { formatDate } from "@/lib/format";
import { getPublicAnnouncement } from "@/lib/queries/public";
import { jsonLd, pageMetadata } from "@/lib/seo";
import { fileUrl } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/announcements/[slug]">) {
  const a = await getPublicAnnouncement((await params).slug);
  if (!a) notFound();
  return pageMetadata({ title: a.title, description: a.excerpt || a.content.replace(/<[^>]+>/g, " "), path: `/announcements/${a.slug}`, imageId: a.coverId, type: "article" });
}

export default async function AnnouncementPage({ params }: PageProps<"/announcements/[slug]">) {
  const a = await getPublicAnnouncement((await params).slug);
  if (!a) notFound();
  const cover = fileUrl(a.coverId);
  const data = {
    "@context": "https://schema.org", "@type": "NewsArticle", headline: a.title, url: `${env().SITE_URL}/announcements/${a.slug}`,
    datePublished: a.publishedAt?.toISOString().slice(0, 10), dateModified: a.updatedAt.toISOString(), author: { "@type": "Person", name: a.authorName },
  };
  return (
    <div className="shell py-8 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />
      <Breadcrumbs items={[{ label: "Announcements", href: "/announcements" }, { label: a.title }]} />
      <article className="mt-10 max-w-3xl">
        <Badge>{a.category}</Badge>
        <h1 className="mt-4 text-3xl font-semibold leading-tight sm:text-4xl">{a.title}</h1>
        <p className="mt-4 text-muted-foreground">{a.publishedAt && <time dateTime={a.publishedAt.toISOString().slice(0, 10)}>{formatDate(a.publishedAt)}</time>}, by {a.authorName}</p>
        {cover && <div className="relative mt-8 aspect-[16/8] overflow-hidden rounded-xl border bg-muted"><Image src={cover} alt="" fill priority sizes="(min-width: 768px) 48rem, 100vw" className="object-cover" /></div>}
        <RichText html={a.content} className="mt-8 text-lg" />
      </article>
    </div>
  );
}
