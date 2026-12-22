import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { formatDate, PROJECT_STATUS_LABELS, RECRUITMENT_STATUS_LABELS } from "@/lib/format";
import type { ProjectStatus, RecruitmentStatus } from "@/generated/prisma/enums";
import type { AnnouncementCardData, ProjectCardData } from "@/lib/queries/public";
import { cn, fileUrl, initials, truncate } from "@/lib/utils";

export function Portrait({ name, photoId, sizes, className }: { name: string; photoId: string | null; sizes: string; className?: string }) {
  const src = fileUrl(photoId);
  return (
    <div className={cn("relative aspect-square w-full overflow-hidden bg-navy", className)}>
      {src ? <Image src={src} alt={`Portrait of ${name}`} fill sizes={sizes} className="object-cover object-[center_28%]" /> : (
        <svg viewBox="0 0 200 200" className="size-full" role="img" aria-label={name}>
          <g fill="none" stroke="#7f9bf0"><circle cx="100" cy="100" r="54" strokeOpacity=".5" /><circle cx="100" cy="100" r="78" strokeOpacity=".28" /><circle cx="100" cy="100" r="102" strokeOpacity=".16" /></g>
          <text x="100" y="101" textAnchor="middle" dominantBaseline="central" fontSize="38" fontWeight="600" fill="#fff" aria-hidden>{initials(name)}</text>
        </svg>
      )}
    </div>
  );
}

export function MemberCard({ member: m }: { member: { slug: string; name: string; designation: string; biography: string | null; researchInterests: string | null; affiliation: string | null; photoId: string | null } }) {
  return (
    <article className="relative flex overflow-hidden rounded-xl border bg-card shadow-card transition-[transform,box-shadow,border-color] duration-300 focus-within:-translate-y-1 focus-within:border-royal/45 focus-within:shadow-pop hover:-translate-y-1 hover:border-royal/45 hover:shadow-pop motion-reduce:transition-none sm:flex-col">
      <Portrait name={m.name} photoId={m.photoId} sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 7rem" className="w-28 shrink-0 sm:aspect-[4/3] sm:w-full" />
      <div className="min-w-0 self-center p-5 sm:self-auto sm:p-6">
        <h3 className="text-lg font-semibold">
          <Link href={`/team/${m.slug}`} className="after:absolute after:inset-0">{m.name}</Link>
        </h3>
        <p className="mt-0.5 text-sm font-medium text-primary">{m.designation}</p>
        {m.affiliation && <p className="mt-1 text-sm text-muted-foreground">{m.affiliation}</p>}
        {m.biography && <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{m.biography}</p>}
      </div>
    </article>
  );
}

const STATUS_VARIANT = { PLANNED: "warning", ONGOING: "info", COMPLETED: "success" } as const;
export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  return <Badge variant={STATUS_VARIANT[status]}>{PROJECT_STATUS_LABELS[status]}</Badge>;
}

const RECRUITMENT_VARIANT = {
  RECRUITING: "success",
  IN_PROGRESS: "info",
  SUBMITTED: "warning",
  ACCEPTED: "success",
  CLOSED: "neutral",
} as const;

export function RecruitmentStatusBadge({ status }: { status: RecruitmentStatus }) {
  return <Badge variant={RECRUITMENT_VARIANT[status]}>{RECRUITMENT_STATUS_LABELS[status]}</Badge>;
}

export function projectDates(p: { startDate: Date | null; endDate: Date | null }) {
  if (p.startDate && p.endDate) return `${formatDate(p.startDate, "short")} to ${formatDate(p.endDate, "short")}`;
  if (p.startDate) return `Started ${formatDate(p.startDate, "short")}`;
  return p.endDate ? `Ends ${formatDate(p.endDate, "short")}` : "";
}

export function ProjectCard({ project: p }: { project: ProjectCardData }) {
  const cover = fileUrl(p.coverId);
  const dates = projectDates(p);
  return (
    <article className="relative flex flex-col overflow-hidden rounded-xl border bg-card shadow-card transition-colors focus-within:border-royal/45 hover:border-royal/45">
      {cover && <div className="relative aspect-[16/8] border-b bg-muted"><Image src={cover} alt="" fill sizes="(min-width: 768px) 36rem, 100vw" className="object-cover" /></div>}
      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5"><ProjectStatusBadge status={p.status} />{dates && <span className="text-sm text-muted-foreground">{dates}</span>}</div>
        <h2 className="mt-3 text-xl font-semibold leading-snug"><Link href={`/projects/${p.slug}`} className="after:absolute after:inset-0">{p.title}</Link></h2>
        <p className="mt-2 leading-relaxed text-muted-foreground">{p.summary}</p>
        <dl className="mt-auto grid gap-1.5 pt-5 text-sm">
          {p.researchArea?.published && <div className="flex gap-2"><dt className="text-muted-foreground">Research area</dt><dd>{p.researchArea.name}</dd></div>}
          {p.members.length > 0 && <div className="flex gap-2"><dt className="text-muted-foreground">Team</dt><dd>{p.members.map((m) => m.teamMember.name).join(", ")}</dd></div>}
        </dl>
      </div>
    </article>
  );
}

const excerptOf = (a: AnnouncementCardData) => a.excerpt || truncate(a.content.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim(), 180);

export function AnnouncementCard({ announcement: a }: { announcement: AnnouncementCardData }) {
  const cover = fileUrl(a.coverId);
  return (
    <article className="relative flex flex-col overflow-hidden rounded-xl border bg-card shadow-card transition-colors focus-within:border-royal/45 hover:border-royal/45">
      {cover && <div className="relative aspect-[16/8] border-b bg-muted"><Image src={cover} alt="" fill sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw" className="object-cover" /></div>}
      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap gap-1.5"><Badge>{a.category}</Badge>{a.featured && <Badge variant="info">Featured</Badge>}</div>
        <h2 className="mt-3 text-lg font-semibold leading-snug"><Link href={`/announcements/${a.slug}`} className="after:absolute after:inset-0">{a.title}</Link></h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{excerptOf(a)}</p>
        <p className="mt-auto pt-5 text-sm text-muted-foreground">{a.publishedAt && <time dateTime={a.publishedAt.toISOString().slice(0, 10)}>{formatDate(a.publishedAt)}</time>}, by {a.authorName}</p>
      </div>
    </article>
  );
}

export function AnnouncementLine({ announcement: a }: { announcement: AnnouncementCardData }) {
  return (
    <article className="relative grid gap-x-8 gap-y-1 py-6 sm:grid-cols-[10rem_minmax(0,1fr)]">
      <p className="text-sm text-muted-foreground sm:pt-1">{formatDate(a.publishedAt)}</p>
      <div>
        <h3 className="text-lg font-semibold leading-snug"><Link href={`/announcements/${a.slug}`} className="after:absolute after:inset-0 hover:text-primary">{a.title}</Link></h3>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">{excerptOf(a)}</p>
      </div>
    </article>
  );
}
