import { notFound } from "next/navigation";
import { ConferenceForm } from "@/components/admin/conference-form";
import { PageTitle } from "@/components/admin/page-title";
import { requireAdmin } from "@/lib/auth/guard";
import { toAoeDateInput, toDateInput } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Edit conference" };

export default async function EditConferencePage({ params }: PageProps<"/admin/conferences/[id]">) {
  await requireAdmin("content:manage");
  const [conference, areas] = await Promise.all([
    prisma.conference.findUnique({ where: { id: (await params).id }, include: { areas: { select: { areaId: true } } } }),
    prisma.researchArea.findMany({ orderBy: [{ displayOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
  ]);
  if (!conference) notFound();
  return (
    <>
      <PageTitle title="Edit conference" description={conference.name} />
      <ConferenceForm
        id={conference.id}
        values={{
          name: conference.name,
          slug: conference.slug,
          trackName: conference.trackName ?? "",
          rank: conference.rank,
          officialUrl: conference.officialUrl,
          location: conference.location ?? "",
          conferenceStartDate: conference.conferenceStartDate ?? "",
          conferenceEndDate: conference.conferenceEndDate ?? "",
          enrollmentDeadlineAt: toAoeDateInput(conference.enrollmentDeadlineAt),
          abstractDeadlineAt: toAoeDateInput(conference.abstractDeadlineAt),
          paperDeadlineAt: toAoeDateInput(conference.paperDeadlineAt),
          commitDeadlineAt: toAoeDateInput(conference.commitDeadlineAt),
          notificationAt: toAoeDateInput(conference.notificationAt),
          pageLimit: conference.pageLimit ?? "",
          fee: conference.fee ?? "",
          reviewType: conference.reviewType ?? "",
          criteria: conference.criteria ?? "",
          submissionNotes: conference.submissionNotes ?? "",
          lastVerifiedAt: toDateInput(conference.lastVerifiedAt),
          areaIds: conference.areas.map((item) => item.areaId),
          published: conference.published,
        }}
        areas={areas}
      />
    </>
  );
}
