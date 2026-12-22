import { BookOpen, Plus } from "lucide-react";
import Link from "next/link";
import { ActivityList } from "@/components/admin/activity-list";
import { PublicationStatusBadge } from "@/components/admin/status-badges";
import { ColumnChart, RowChart } from "@/components/admin/overview-charts";
import { PageTitle } from "@/components/admin/page-title";
import { EmptyState } from "@/components/public/page-parts";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { can } from "@/lib/auth/permissions";
import { requireAdmin } from "@/lib/auth/guard";
import { formatDateTime, PROJECT_STATUS_LABELS } from "@/lib/format";
import { getOverview } from "@/lib/queries/admin";
import { cn } from "@/lib/utils";

export const metadata = { title: "Overview" };

export default async function OverviewPage({ searchParams }: PageProps<"/admin">) {
  const admin = await requireAdmin("content:manage");
  const { denied } = await searchParams;
  const o = await getOverview(can(admin.role, "logs:view"));
  const figures = [
    ["Total publications", o.publications.total, "/admin/publications"], ["Published", o.publications.published, "/admin/publications?status=PUBLISHED"],
    ["Drafts", o.publications.draft, "/admin/publications?status=DRAFT"], ["Unread messages", o.unread, "/admin/messages?view=unread"],
    ["Total projects", o.projects.total, "/admin/projects"], ["Active projects", o.projects.ongoing, "/admin/projects?status=ONGOING"],
    ["Researchers", o.members, "/admin/team"], ["Research areas", o.areas, "/admin/research-areas"],
  ] as const;

  return (
    <>
      {denied && <p role="alert" className="mb-6 rounded-md bg-warning/12 px-4 py-3 text-sm text-warning">Only super admins can open that page.</p>}
      <PageTitle title="Overview"><Link href="/admin/publications/new" className={buttonVariants()}><Plus />New publication</Link></PageTitle>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border shadow-card lg:grid-cols-4">
        {figures.map(([label, value, href]) => (
          <div key={label} className="relative flex flex-col-reverse justify-end bg-card px-5 py-4 transition-colors hover:bg-accent/60">
            <dt className="text-sm text-muted-foreground"><Link href={href} className="after:absolute after:inset-0">{label}</Link></dt>
            <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2 2xl:grid-cols-3">
        <Card><CardHeader><CardTitle>Publications by year</CardTitle></CardHeader><CardContent>
          {o.byYear.length ? <ColumnChart data={o.byYear} caption="Publications by year" unit="publication" /> : <EmptyChart>Years appear once you add a publication.</EmptyChart>}
        </CardContent></Card>
        <Card><CardHeader><CardTitle>Publications by research category</CardTitle></CardHeader><CardContent>
          {o.byArea.length ? <RowChart data={o.byArea} caption="Publications by research category" unit="publication" /> : <EmptyChart>Assign research areas to publications to see this.</EmptyChart>}
        </CardContent></Card>
        <Card className="lg:col-span-2 2xl:col-span-1"><CardHeader><CardTitle>Project status</CardTitle></CardHeader><CardContent>
          {o.projects.total ? <RowChart data={o.projects.byStatus.map((s) => ({ name: PROJECT_STATUS_LABELS[s.status], value: s.count }))} caption="Projects by status" unit="project" /> : <EmptyChart>Add a project to see this.</EmptyChart>}
        </CardContent></Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <Card className="overflow-hidden">
          <CardHeader className="pb-4"><CardTitle>Recent publications</CardTitle></CardHeader>
          {o.recent.length ? (
            <Table className="border-t">
              <TableHeader><TableRow className="hover:bg-transparent"><TableHead>Title</TableHead><TableHead>Status</TableHead><TableHead>Added</TableHead></TableRow></TableHeader>
              <TableBody>{o.recent.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="min-w-60"><Link href={`/admin/publications/${p.id}`} className="line-clamp-2 font-medium hover:text-primary">{p.title}</Link></TableCell>
                  <TableCell><PublicationStatusBadge status={p.status} /></TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(p.createdAt, false)}</TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
          ) : (
            <CardContent><EmptyState icon={BookOpen} title="No publications yet"><p>Add the lab&apos;s first paper. You can save it as a draft and publish later.</p><Link href="/admin/publications/new" className={cn(buttonVariants({ size: "sm" }), "mt-4")}>Add a publication</Link></EmptyState></CardContent>
          )}
        </Card>
        <Card><CardHeader><CardTitle>Recent activity</CardTitle></CardHeader><CardContent>{o.activity.length ? <ActivityList items={o.activity} /> : <p className="text-sm text-muted-foreground">Changes made in the admin will be listed here.</p>}</CardContent></Card>
      </div>
    </>
  );
}

function EmptyChart({ children }: { children: string }) {
  return <p className="grid h-40 place-items-center rounded-md border border-dashed px-6 text-center text-sm text-muted-foreground">{children}</p>;
}
