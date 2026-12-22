import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/admin/page-title";
import { PublicationView } from "@/components/publications/publication-view";
import { buttonVariants } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth/guard";
import { PUBLICATION_STATUS_LABELS } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { publicationDetailInclude } from "@/lib/queries/public";

export const metadata = { title: "Preview" };

export default async function PreviewPage({ params }: PageProps<"/admin/publications/[id]/preview">) {
  await requireAdmin("content:manage");
  const p = await prisma.publication.findUnique({ where: { id: (await params).id }, include: publicationDetailInclude });
  if (!p) notFound();
  return (
    <>
      <PageTitle title="Preview" description={`Status: ${PUBLICATION_STATUS_LABELS[p.status]}. This is how the page looks to visitors once published.`}>
        <Link href={`/admin/publications/${p.id}`} className={buttonVariants()}>Edit</Link>
      </PageTitle>
      <div className="rounded-xl border bg-background p-5 sm:p-10"><PublicationView publication={p} /></div>
    </>
  );
}
