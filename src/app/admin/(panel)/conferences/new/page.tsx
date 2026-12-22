import { ConferenceForm } from "@/components/admin/conference-form";
import { PageTitle } from "@/components/admin/page-title";
import { requireAdmin } from "@/lib/auth/guard";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "New conference" };

export default async function NewConferencePage() {
  await requireAdmin("content:manage");
  const areas = await prisma.researchArea.findMany({ orderBy: [{ displayOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } });
  return (
    <>
      <PageTitle title="New conference" description="Draft a conference record and verify every public detail against its official call." />
      <ConferenceForm values={{
        name: "", slug: "", trackName: "", rank: "A_STAR", officialUrl: "", location: "",
        conferenceStartDate: "", conferenceEndDate: "", enrollmentDeadlineAt: "", abstractDeadlineAt: "", paperDeadlineAt: "",
        commitDeadlineAt: "", notificationAt: "", pageLimit: "", fee: "", reviewType: "", criteria: "",
        submissionNotes: "", lastVerifiedAt: "", areaIds: [], published: false,
      }} areas={areas} />
    </>
  );
}
