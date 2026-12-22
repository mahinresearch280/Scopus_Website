import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTitle } from "@/components/admin/page-title";
import { PublicationForm } from "@/components/admin/publication-form";
import { buttonVariants } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth/guard";
import { getPublicationForEdit, getPublicationFormOptions } from "@/lib/queries/admin";
import { uploadLimits } from "@/lib/upload-limits";

export const metadata = { title: "Edit publication" };

export default async function EditPublicationPage({ params }: PageProps<"/admin/publications/[id]">) {
  await requireAdmin("content:manage");
  const [p, options] = await Promise.all([getPublicationForEdit((await params).id), getPublicationFormOptions()]);
  if (!p) notFound();
  return (
    <>
      <PageTitle title="Edit publication" description={p.title}>
        {p.status === "PUBLISHED" && <Link href={`/publications/${p.slug}`} target="_blank" className={buttonVariants({ variant: "outline" })}><ExternalLink />View on website</Link>}
      </PageTitle>
      <PublicationForm key={p.id} id={p.id} savedStatus={p.status} values={p.values} files={p.files} limits={uploadLimits()} {...options} />
    </>
  );
}
