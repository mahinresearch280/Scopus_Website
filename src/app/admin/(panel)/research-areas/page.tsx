import { FlaskConical, Plus } from "lucide-react";
import Link from "next/link";
import { deleteResearchArea, setResearchAreaPublished } from "@/actions/research-areas";
import { ListEmpty, ListFooter, PER_PAGE, readList, SortHead } from "@/components/admin/list-parts";
import { ListToolbar } from "@/components/admin/list-toolbar";
import { PageTitle } from "@/components/admin/page-title";
import { RowActions } from "@/components/admin/row-actions";
import { PublishedBadge } from "@/components/admin/status-badges";
import { AreaIcon } from "@/components/public/area-icon";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth/guard";
import { formatDateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Research areas" };

export default async function ResearchAreasAdminPage({ searchParams }: PageProps<"/admin/research-areas">) {
  await requireAdmin("content:manage");
  const list = readList(await searchParams, ["order", "name", "created"], "order.asc");
  const state = list.get("status");
  const where = {
    ...(list.q ? { OR: [{ name: { contains: list.q } }, { summary: { contains: list.q } }] } : {}),
    ...(state === "published" || state === "draft" ? { published: state === "published" } : {}),
  };
  const column = { order: "displayOrder", name: "name", created: "createdAt" }[list.key];
  const [total, rows] = await Promise.all([
    prisma.researchArea.count({ where }),
    prisma.researchArea.findMany({ where, orderBy: [{ [column]: list.dir }, { name: "asc" }], skip: (list.page - 1) * PER_PAGE, take: PER_PAGE, include: { _count: { select: { publications: true } } } }),
  ]);
  return (
    <>
      <PageTitle title="Research areas"><Link href="/admin/research-areas/new" className={buttonVariants()}><Plus />New research area</Link></PageTitle>
      <Card className="overflow-hidden">
        <ListToolbar placeholder="Search research areas" filters={[{ name: "status", label: "Any status", options: [{ value: "published", label: "Published" }, { value: "draft", label: "Draft" }] }]} />
        {rows.length ? (
          <>
            <Table>
              <TableHeader><TableRow className="hover:bg-transparent"><SortHead state={list} column="order">Order</SortHead><SortHead state={list} column="name">Name</SortHead><TableHead>Publications</TableHead><TableHead>Status</TableHead><SortHead state={list} column="created">Created</SortHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
              <TableBody>{rows.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="w-20 tabular-nums text-muted-foreground">{a.displayOrder}</TableCell>
                  <TableCell className="min-w-56"><Link href={`/admin/research-areas/${a.id}`} className="flex items-center gap-3 font-medium hover:text-primary"><AreaIcon name={a.icon} className="size-5 shrink-0 text-primary" />{a.name}</Link></TableCell>
                  <TableCell className="tabular-nums">{a._count.publications}</TableCell>
                  <TableCell><PublishedBadge published={a.published} /></TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(a.createdAt, false)}</TableCell>
                  <TableCell className="text-right"><RowActions label={a.name} viewHref={a.published ? `/research/${a.slug}` : undefined} editHref={`/admin/research-areas/${a.id}`} actions={[
                    a.published ? { label: "Unpublish", icon: "hide", run: setResearchAreaPublished.bind(null, { id: a.id, published: false }), success: "Research area unpublished" } : { label: "Publish", icon: "publish", run: setResearchAreaPublished.bind(null, { id: a.id, published: true }), success: "Research area published" },
                    { label: "Delete", icon: "delete", run: deleteResearchArea.bind(null, { id: a.id }), success: "Research area deleted", confirm: { title: `Delete ${a.name}?`, description: a._count.publications ? `${a._count.publications} linked ${a._count.publications === 1 ? "publication loses" : "publications lose"} this category but will not be deleted.` : "This cannot be undone." } },
                  ]} /></TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
            <ListFooter state={list} total={total} />
          </>
        ) : <ListEmpty icon={FlaskConical} filtered={Boolean(list.q || state)} title="No research areas yet">Add the fields your lab works in.</ListEmpty>}
      </Card>
    </>
  );
}
