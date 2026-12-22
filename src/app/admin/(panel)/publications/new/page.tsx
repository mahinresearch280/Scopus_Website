import { PageTitle } from "@/components/admin/page-title";
import { PublicationForm } from "@/components/admin/publication-form";
import { requireAdmin } from "@/lib/auth/guard";
import { blankPublication, getPublicationFormOptions } from "@/lib/queries/admin";
import { uploadLimits } from "@/lib/upload-limits";

export const metadata = { title: "New publication" };

export default async function NewPublicationPage() {
  await requireAdmin("content:manage");
  const options = await getPublicationFormOptions();
  return (
    <>
      <PageTitle title="New publication" description="Only the title and year are needed to save a draft." />
      <PublicationForm values={blankPublication()} files={{ pdf: null, cover: null }} limits={uploadLimits()} {...options} />
    </>
  );
}
