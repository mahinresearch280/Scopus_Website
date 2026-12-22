import { ArrowLeft, Download, ExternalLink } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ApplicationReviewForm } from "@/components/admin/application-review-form";
import { PageTitle } from "@/components/admin/page-title";
import { ApplicationStatusBadge } from "@/components/admin/status-badges";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth/guard";
import { formatDateTime, formatBytes } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";

export const metadata = { title: "Review application" };

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return <div><dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt><dd className="mt-1 whitespace-pre-line">{children}</dd></div>;
}

export default async function ReviewApplicationPage({ params }: PageProps<"/admin/applications/[id]">) {
  await requireAdmin("content:manage");
  const application = await prisma.researchApplication.findUnique({
    where: { id: (await params).id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      institution: true,
      department: true,
      academicYear: true,
      skills: true,
      weeklyHours: true,
      motivation: true,
      githubUrl: true,
      scholarUrl: true,
      status: true,
      privateNotes: true,
      createdAt: true,
      cv: { select: { originalName: true, size: true, kind: true } },
      position: { select: { number: true, status: true } },
      recruitmentProject: { select: { id: true, slug: true, title: true, researchArea: { select: { name: true } } } },
    },
  });
  if (!application) notFound();
  return (
    <>
      <PageTitle title="Review application" description={`Submitted ${formatDateTime(application.createdAt)}`}>
        <Link href="/admin/applications" className={buttonVariants({ variant: "outline" })}><ArrowLeft />All applications</Link>
      </PageTitle>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Card><CardContent className="grid gap-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">{application.name}</h2>
            <ApplicationStatusBadge status={application.status} />
          </div>
          <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            <Detail label="Email"><a className="text-primary hover:underline" href={`mailto:${application.email}`}>{application.email}</a></Detail>
            <Detail label="Phone">{application.phone || "Not provided"}</Detail>
            <Detail label="Institution">{application.institution}</Detail>
            <Detail label="Department">{application.department}</Detail>
            <Detail label="Year of study">{application.academicYear}</Detail>
            <Detail label="Weekly hours">{application.weeklyHours}</Detail>
            <Detail label="Project"><Link className="text-primary hover:underline" href={`/admin/collaborations/${application.recruitmentProject.id}`}>{application.recruitmentProject.title}</Link></Detail>
            <Detail label="Research area">{application.recruitmentProject.researchArea.name}</Detail>
            <Detail label="Position">{application.position.number} ({application.position.status.replaceAll("_", " ").toLowerCase()})</Detail>
          </dl>
          <div>
            <h3 className="text-sm font-medium text-muted-foreground">Skills and experience</h3>
            <p className="mt-2 whitespace-pre-line leading-relaxed">{application.skills}</p>
          </div>
          <div>
            <h3 className="text-sm font-medium text-muted-foreground">Motivation</h3>
            <p className="mt-2 whitespace-pre-line leading-relaxed">{application.motivation}</p>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            {application.githubUrl && <a className="inline-flex items-center gap-1 text-primary hover:underline" href={application.githubUrl} target="_blank" rel="noopener noreferrer">GitHub <ExternalLink className="size-3.5" aria-hidden /></a>}
            {application.scholarUrl && <a className="inline-flex items-center gap-1 text-primary hover:underline" href={application.scholarUrl} target="_blank" rel="noopener noreferrer">Google Scholar <ExternalLink className="size-3.5" aria-hidden /></a>}
          </div>
        </CardContent></Card>
        <aside className="grid gap-5">
          <Card><CardContent className="grid gap-3">
            <h2 className="font-semibold">Private CV</h2>
            <p className="text-sm text-muted-foreground">{application.cv.kind === "CV" ? application.cv.originalName : "CV unavailable"} · {formatBytes(application.cv.size)}</p>
            {application.cv.kind === "CV" && (
              <Link href={`/admin/applications/${application.id}/cv`} className={cn(buttonVariants({ variant: "outline" }), "w-full")}><Download />Download CV</Link>
            )}
            <p className="text-xs leading-relaxed text-muted-foreground">This file is not publicly accessible. It is only served to signed-in administrators.</p>
          </CardContent></Card>
          <div>
            <h2 className="mb-3 text-lg font-semibold">Review</h2>
            <ApplicationReviewForm id={application.id} initialStatus={application.status} initialNotes={application.privateNotes ?? ""} />
          </div>
        </aside>
      </div>
    </>
  );
}
