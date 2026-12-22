import { notFound } from "next/navigation";
import { TeamMemberForm } from "@/components/admin/content-forms";
import { PageTitle } from "@/components/admin/page-title";
import { requireAdmin } from "@/lib/auth/guard";
import { prisma } from "@/lib/prisma";
import { uploadLimits } from "@/lib/upload-limits";

export const metadata = { title: "Edit team member" };

export default async function EditTeamMemberPage({ params }: PageProps<"/admin/team/[id]">) {
  await requireAdmin("content:manage");
  const m = await prisma.teamMember.findUnique({ where: { id: (await params).id } });
  if (!m) notFound();
  const s = (v: string | null) => v ?? "";
  return (
    <>
      <PageTitle title="Edit team member" description={m.name} />
      <TeamMemberForm id={m.id} imageMb={uploadLimits().image} values={{
        name: m.name, slug: m.slug, designation: m.designation, category: m.category, biography: s(m.biography), academicInterests: s(m.academicInterests), researchInterests: s(m.researchInterests), qualifications: s(m.qualifications),
        affiliation: s(m.affiliation), email: s(m.email), linkedinUrl: s(m.linkedinUrl), scholarUrl: s(m.scholarUrl), orcidUrl: s(m.orcidUrl), websiteUrl: s(m.websiteUrl), profileLinks: s(m.profileLinks), photoId: s(m.photoId), displayOrder: m.displayOrder,
      }} />
    </>
  );
}
