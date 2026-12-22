import { History } from "lucide-react";
import { ActivityText } from "@/components/admin/activity-list";
import { ListEmpty, ListFooter, PER_PAGE, readList, SortHead } from "@/components/admin/list-parts";
import { ListToolbar } from "@/components/admin/list-toolbar";
import { PageTitle } from "@/components/admin/page-title";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth/guard";
import { formatDateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Activity logs" };
const TYPES = ["Publication", "Research area", "Project", "Team member", "Announcement", "Message", "Settings", "Admin user", "Account"];

export default async function ActivityPage({ searchParams }: PageProps<"/admin/activity">) {
  await requireAdmin("logs:view");
  const list = readList(await searchParams, ["date"], "date.desc");
  const type = TYPES.find((t) => t === list.get("type"));
  const where = { ...(type ? { entityType: type } : {}), ...(list.q ? { OR: [{ adminName: { contains: list.q } }, { entityLabel: { contains: list.q } }, { action: { contains: list.q } }] } : {}) };
  const [total, rows] = await Promise.all([
    prisma.activityLog.count({ where }),
    prisma.activityLog.findMany({ where, orderBy: { createdAt: list.dir }, skip: (list.page - 1) * PER_PAGE, take: PER_PAGE }),
  ]);
  return (
    <>
      <PageTitle title="Activity logs" description="Who changed what, and when. Entries cannot be edited." />
      <Card className="overflow-hidden">
        <ListToolbar placeholder="Search by person or item" filters={[{ name: "type", label: "Any type", options: TYPES.map((t) => ({ value: t, label: t })) }]} />
        {rows.length ? (
          <>
            <Table>
              <TableHeader><TableRow className="hover:bg-transparent"><TableHead>Activity</TableHead><TableHead>Type</TableHead><SortHead state={list} column="date">Date</SortHead></TableRow></TableHeader>
              <TableBody>{rows.map((a) => <TableRow key={a.id}><TableCell className="min-w-72"><ActivityText item={a} /></TableCell><TableCell><Badge>{a.entityType}</Badge></TableCell><TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(a.createdAt)}</TableCell></TableRow>)}</TableBody>
            </Table>
            <ListFooter state={list} total={total} />
          </>
        ) : <ListEmpty icon={History} filtered={Boolean(list.q || type)} title="No activity yet">Changes made in the admin will be listed here.</ListEmpty>}
      </Card>
    </>
  );
}
