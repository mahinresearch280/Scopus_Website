import { notFound } from "next/navigation";
import { AnnouncementForm } from "@/components/admin/content-forms";
import { PageTitle } from "@/components/admin/page-title";
import { requireAdmin } from "@/lib/auth/guard";
import { toDateInput } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { getAnnouncementCategories } from "@/lib/queries/announcement-options";
import { uploadLimits } from "@/lib/upload-limits";

export const metadata = { title: "Edit announcement" };

export default async function EditAnnouncementPage({ params }: PageProps<"/admin/announcements/[id]">) {
  await requireAdmin("content:manage");
  const a = await prisma.announcement.findUnique({ where: { id: (await params).id } });
  if (!a) notFound();
  return (
    <>
      <PageTitle title="Edit announcement" description={a.title} />
      <AnnouncementForm id={a.id} imageMb={uploadLimits().image} categories={await getAnnouncementCategories()} values={{ title: a.title, slug: a.slug, excerpt: a.excerpt ?? "", content: a.content, category: a.category, authorName: a.authorName, publishedAt: toDateInput(a.publishedAt), coverId: a.coverId ?? "", featured: a.featured, published: a.published }} />
    </>
  );
}
