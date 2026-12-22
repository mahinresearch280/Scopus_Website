import { Plus, Users } from "lucide-react";
import Link from "next/link";
import { deleteTeamMember } from "@/actions/team";
import { ListEmpty, ListFooter, PER_PAGE, readList, SortHead } from "@/components/admin/list-parts";
import { ListToolbar } from "@/components/admin/list-toolbar";
import { PageTitle } from "@/components/admin/page-title";
import { RowActions } from "@/components/admin/row-actions";
import { Portrait } from "@/components/public/cards";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth/guard";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Team members" };

export default async function TeamAdminPage({ searchParams }: PageProps<"/admin/team">) {
  await requireAdmin("content:manage");
  const list = readList(await searchParams, ["order", "name", "designation"], "order.asc");
  const where = list.q ? { OR: [{ name: { contains: list.q } }, { designation: { contains: list.q } }, { affiliation: { contains: list.q } }] } : {};
  const column = { order: "displayOrder", name: "name", designation: "designation" }[list.key];
  const [total, rows] = await Promise.all([
    prisma.teamMember.count({ where }),
    prisma.teamMember.findMany({ where, orderBy: [{ [column]: list.dir }, { name: "asc" }], skip: (list.page - 1) * PER_PAGE, take: PER_PAGE, include: { author: { select: { _count: { select: { publications: true } } } } } }),
  ]);
  return (
    <>
      <PageTitle title="Team members" description="People shown on the website. They do not get admin access; add that under Admin Users."><Link href="/admin/team/new" className={buttonVariants()}><Plus />New team member</Link></PageTitle>
      <Card className="overflow-hidden">
        <ListToolbar placeholder="Search team members" />
        {rows.length ? (
          <>
            <Table>
              <TableHeader><TableRow className="hover:bg-transparent"><SortHead state={list} column="order">Order</SortHead><SortHead state={list} column="name">Name</SortHead><SortHead state={list} column="designation">Designation</SortHead><TableHead>Publications</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
              <TableBody>{rows.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="w-20 tabular-nums text-muted-foreground">{m.displayOrder}</TableCell>
                  <TableCell className="min-w-56"><Link href={`/admin/team/${m.id}`} className="flex items-center gap-3 font-medium hover:text-primary"><span className="size-9 shrink-0 overflow-hidden rounded-full"><Portrait name={m.name} photoId={m.photoId} sizes="36px" /></span>{m.name}</Link></TableCell>
                  <TableCell className="text-muted-foreground">{m.designation}</TableCell>
                  <TableCell className="tabular-nums">{m.author?._count.publications ?? 0}</TableCell>
                  <TableCell className="text-right"><RowActions label={m.name} viewHref={`/team/${m.slug}`} editHref={`/admin/team/${m.id}`} actions={[
                    { label: "Delete", icon: "delete", run: deleteTeamMember.bind(null, { id: m.id }), success: "Team member deleted", confirm: { title: `Delete ${m.name}?`, description: "Their profile will be removed and they will be taken off projects. Their name stays on their publications." } },
                  ]} /></TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
            <ListFooter state={list} total={total} />
          </>
        ) : <ListEmpty icon={Users} filtered={Boolean(list.q)} title="No team members yet">Add the people who work in the lab.</ListEmpty>}
      </Card>
    </>
  );
}
