import { CalendarDays, ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader, SectionHeading } from "@/components/public/page-parts";
import { formatAoeDeadline, formatDate, daysUntil } from "@/lib/format";
import { getPublicConferenceAreas, getPublicConferences, param } from "@/lib/queries/public";
import { pageMetadata } from "@/lib/seo";

export const generateMetadata = () => pageMetadata({
  title: "Conferences",
  description: "Verified CORE A* and A research conference calls, submission deadlines, and paper requirements.",
  path: "/conferences",
});

function Deadline({ label, date }: { label: string; date: Date | null }) {
  if (!date) return <div className="grid gap-1"><dt className="text-sm font-medium">{label}</dt><dd className="text-sm text-muted-foreground">TBA</dd></div>;
  const { aoe, dhaka } = formatAoeDeadline(date);
  return (
    <div className="grid gap-1">
      <dt className="text-sm font-medium">{label}</dt>
      <dd>
        <time dateTime={date.toISOString()} className="text-sm">{aoe} AoE</time>
        <span className="mt-0.5 block text-xs text-muted-foreground">{dhaka} Asia/Dhaka</span>
      </dd>
    </div>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return <div><dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt><dd className="mt-1 whitespace-pre-line text-sm leading-relaxed">{children}</dd></div>;
}

export default async function ConferencesPage({ searchParams }: PageProps<"/conferences">) {
  const params = await searchParams;
  const requestedArea = param(params, "area");
  const requestedRank = param(params, "rank");
  const rank = requestedRank === "A_STAR" || requestedRank === "A" ? requestedRank : "";
  const requestedStatus = param(params, "status");
  const status = requestedStatus === "open" || requestedStatus === "closed" ? requestedStatus : "";
  const [areas, allConferences] = await Promise.all([
    getPublicConferenceAreas(),
    getPublicConferences({ area: "", rank, status }),
  ]);
  const area = areas.some((item) => item.slug === requestedArea) ? requestedArea : "";
  const conferences = area
    ? allConferences.filter((conference) => conference.areas.some(({ area: item }) => item.slug === area))
    : allConferences;
  const now = new Date();

  return (
    <>
      <PageHeader title="CORE research conferences" intro="A curated list of A* and A venues. Deadlines are shown in Anywhere on Earth (UTC−12) and Asia/Dhaka time; unverified details remain TBA." />
      <div className="shell py-10 sm:py-14">
        <Card className="mb-9 p-5 sm:p-6">
          <form method="get" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
            <label className="grid gap-2 text-sm font-medium" htmlFor="conference-area">
              Research area
              <select id="conference-area" name="area" defaultValue={area} className="h-10 rounded-md border border-input bg-card px-3 text-sm font-normal">
                <option value="">All areas</option>
                {areas.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
              </select>
            </label>
            <label className="grid gap-2 text-sm font-medium" htmlFor="conference-rank">
              CORE rank
              <select id="conference-rank" name="rank" defaultValue={rank} className="h-10 rounded-md border border-input bg-card px-3 text-sm font-normal">
                <option value="">All ranks</option>
                <option value="A_STAR">A*</option>
                <option value="A">A</option>
              </select>
            </label>
            <label className="grid gap-2 text-sm font-medium" htmlFor="conference-status">
              Submission status
              <select id="conference-status" name="status" defaultValue={status} className="h-10 rounded-md border border-input bg-card px-3 text-sm font-normal">
                <option value="">Open and closed</option>
                <option value="open">Open</option>
                <option value="closed">Closed</option>
              </select>
            </label>
            <Button type="submit">Apply filters</Button>
          </form>
        </Card>

        <SectionHeading title={`${conferences.length} ${conferences.length === 1 ? "conference" : "conferences"}`} />
        {conferences.length ? (
          <ul className="grid gap-6">
            {conferences.map((conference) => {
              const primaryDeadline = conference.paperDeadlineAt ?? conference.abstractDeadlineAt;
              const closed = primaryDeadline ? primaryDeadline <= now : null;
              const dates = [conference.conferenceStartDate, conference.conferenceEndDate].filter(Boolean).join(" – ");
              return (
                <li key={conference.id}>
                  <Card id={conference.slug} className="scroll-mt-24 overflow-hidden transition-[border-color,box-shadow] hover:border-royal/35 hover:shadow-pop">
                    <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_16rem]">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="info">{conference.rank === "A_STAR" ? "CORE A*" : "CORE A"}</Badge>
                          {closed === true && <Badge variant="neutral">Closed</Badge>}
                          {closed === false && <Badge variant="success">Open</Badge>}
                          {closed === null && <Badge variant="outline">Deadline TBA</Badge>}
                          {conference.trackName && <span className="text-xs text-muted-foreground">{conference.trackName}</span>}
                        </div>
                        <h2 className="mt-3 text-xl font-semibold sm:text-2xl">{conference.name}</h2>
                        <p className="mt-2 text-sm text-muted-foreground">{[dates, conference.location].filter(Boolean).join(" · ") || "Conference dates and location: TBA"}</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {conference.areas.map(({ area: item }) => <span key={item.slug} className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">{item.name}</span>)}
                        </div>
                        <dl className="mt-6 grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-4">
                          <Deadline label="Enrollment" date={conference.enrollmentDeadlineAt} />
                          <Deadline label="Abstract" date={conference.abstractDeadlineAt} />
                          <Deadline label="Paper" date={conference.paperDeadlineAt} />
                          <Deadline label="Commit" date={conference.commitDeadlineAt} />
                          <Deadline label="Notification" date={conference.notificationAt} />
                        </dl>
                        <div className="mt-6 grid gap-x-6 gap-y-5 border-t pt-5 sm:grid-cols-2">
                          <Detail label="Page limit">{conference.pageLimit || "TBA"}</Detail>
                          <Detail label="Fee">{conference.fee || "TBA"}</Detail>
                          <Detail label="Review type">{conference.reviewType || "TBA"}</Detail>
                          <Detail label="Criteria">{conference.criteria || "TBA"}</Detail>
                        </div>
                        {conference.submissionNotes && <p className="mt-5 border-t pt-4 text-sm leading-relaxed text-muted-foreground">{conference.submissionNotes}</p>}
                      </div>
                      <aside className="flex flex-col justify-between gap-5 rounded-xl bg-muted/50 p-4 sm:p-5">
                        <div>
                          <div className="flex items-center gap-2 text-sm font-medium">
                            <CalendarDays className="size-4 text-primary" aria-hidden />
                            {primaryDeadline && closed === false ? `${daysUntil(primaryDeadline)} days left` : closed ? "Submission closed" : "Deadline TBA"}
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Status follows the main paper deadline; passed deadlines are shown as closed automatically.</p>
                        </div>
                        <div className="grid gap-3">
                          <a href={conference.officialUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                            Official call <ExternalLink className="size-4" aria-hidden />
                          </a>
                          <p className="text-xs text-muted-foreground">Last verified: {formatDate(conference.lastVerifiedAt) || "TBA"}</p>
                        </div>
                      </aside>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">No conferences match these filters.</div>
        )}
      </div>
    </>
  );
}
