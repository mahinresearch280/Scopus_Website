import { TeamMemberForm } from "@/components/admin/content-forms";
import { PageTitle } from "@/components/admin/page-title";
import { requireAdmin } from "@/lib/auth/guard";
import { prisma } from "@/lib/prisma";
import { uploadLimits } from "@/lib/upload-limits";

export const metadata = { title: "New team member" };

export default async function NewTeamMemberPage() {
  await requireAdmin("content:manage");
  const last = await prisma.teamMember.aggregate({ _max: { displayOrder: true } });
  return (
    <>
      <PageTitle title="New team member" />
      <TeamMemberForm imageMb={uploadLimits().image} values={{
        name: "", slug: "", designation: "", category: "CORE_TEAM", biography: "", academicInterests: "", researchInterests: "", qualifications: "", affiliation: "", email: "",
        linkedinUrl: "", scholarUrl: "", orcidUrl: "", websiteUrl: "", profileLinks: "", photoId: "", displayOrder: (last._max.displayOrder ?? 0) + 1,
      }} />
    </>
  );
}
