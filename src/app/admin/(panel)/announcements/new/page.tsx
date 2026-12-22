import { AnnouncementForm } from "@/components/admin/content-forms";
import { PageTitle } from "@/components/admin/page-title";
import { requireAdmin } from "@/lib/auth/guard";
import { getAnnouncementCategories } from "@/lib/queries/announcement-options";
import { uploadLimits } from "@/lib/upload-limits";

export const metadata = { title: "New announcement" };

export default async function NewAnnouncementPage() {
  const admin = await requireAdmin("content:manage");
  return (
    <>
      <PageTitle title="New announcement" />
      <AnnouncementForm imageMb={uploadLimits().image} categories={await getAnnouncementCategories()} values={{ title: "", slug: "", excerpt: "", content: "", category: "News", authorName: admin.name, publishedAt: "", coverId: "", featured: false, published: false }} />
    </>
  );
}
