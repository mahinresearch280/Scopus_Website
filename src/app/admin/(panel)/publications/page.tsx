import { BookOpen, Plus, Star } from "lucide-react";
import Link from "next/link";
import { deletePublication, setPublicationFeatured, setPublicationStatus } from "@/actions/publications";
import { ListEmpty, ListFooter, PER_PAGE, readList, SortHead } from "@/components/admin/list-parts";
import { ListToolbar } from "@/components/admin/list-toolbar";
import { PageTitle } from "@/components/admin/page-title";
import { RowActions, type RowAction } from "@/components/admin/row-actions";
import { PublicationStatusBadge } from "@/components/admin/status-badges";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Prisma } from "@/generated/prisma/client";
import { PublicationStatus, PublicationType } from "@/generated/prisma/enums";
import { requireAdmin } from "@/lib/auth/guard";
import { formatDateTime, PUBLICATION_STATUS_LABELS, PUBLICATION_TYPE_LABELS } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { publicationSearchWhere } from "@/lib/queries/public";
import { enumValue } from "@/lib/utils";

export const metadata = { title: "Publications" };

type Row = { id: string; title: string; status: PublicationStatus; featured: boolean };

function actionsFor(p: Row): RowAction[] {
  const set = (status: PublicationStatus) => setPublicationStatus.bind(null, { id: p.id, status });
  return [
    ...(p.status === "PUBLISHED"
      ? [{ label: "Unpublish", icon: "hide", run: set("DRAFT"), success: "Unpublished and moved to drafts" }]
      : [{ label: "Publish", icon: "publish", run: set("PUBLISHED"), success: "Paper published" }]),
    p.status === "ARCHIVED"
      ? { label: "Restore to drafts", icon: "restore", run: set("DRAFT"), success: "Restored to drafts" }
      : { label: "Archive", icon: "archive", run: set("ARCHIVED"), success: "Paper archived" },
    { label: p.featured ? "Stop featuring" : "Feature", icon: p.featured ? "unfeature" : "feature", run: setPublicationFeatured.bind(null, { id: p.id, featured: !p.featured }), success: p.featured ? "No longer featured" : "Paper featured" },
    {
      label: "Delete", icon: "delete", run: deletePublication.bind(null, { id: p.id }), success: "Paper deleted",
      confirm: { title: "Delete this paper?", description: `“${p.title}” and its files will be deleted permanently. To hide it and keep it, archive it instead.` },
    },
  ];
}

export default async function PublicationsAdminPage({ searchParams }: PageProps<"/admin/publications">) {
  await requireAdmin("content:manage");
  const list = readList(await searchParams, ["title", "year", "status", "created"], "created.desc");
  const status = enumValue(PublicationStatus, list.get("status"));
  const type = enumValue(PublicationType, list.get("type"));
  const area = list.get("area");
  const where: Prisma.PublicationWhereInput = { ...publicationSearchWhere(list.q, "all"), ...(status ? { status } : {}), ...(type ? { type } : {}), ...(area ? { areas: { some: { id: area } } } : {}) };
  const column = { title: "title", year: "publicationYear", status: "status", created: "createdAt" }[list.key];
  const [total, rows, areas] = await Promise.all([
    prisma.publication.count({ where }),
    prisma.publication.findMany({
      where, orderBy: [{ [column]: list.dir }, { id: "asc" }], skip: (list.page - 1) * PER_PAGE, take: PER_PAGE,
      select: {
        id: true, slug: true, title: true, status: true, featured: true, publicationYear: true, createdAt: true,
        areas: { select: { name: true } }, authors: { orderBy: { position: "asc" }, select: { author: { select: { name: true } } } },
      },
    }),
    prisma.researchArea.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <>
      <PageTitle title="Publications"><Link href="/admin/publications/new" className={buttonVariants()}><Plus />New publication</Link></PageTitle>
      <Card className="overflow-hidden">
        <ListToolbar placeholder="Search title, author, keyword or DOI" filters={[
          { name: "status", label: "Any status", options: Object.values(PublicationStatus).map((v) => ({ value: v, label: PUBLICATION_STATUS_LABELS[v] })) },
          { name: "type", label: "Any type", options: Object.values(PublicationType).map((v) => ({ value: v, label: PUBLICATION_TYPE_LABELS[v] })) },
          { name: "area", label: "Any category", options: areas.map((a) => ({ value: a.id, label: a.name })) },
        ]} />
        {rows.length ? (
          <>
            <Table>
              <TableHeader><TableRow className="hover:bg-transparent">
                <SortHead state={list} column="title">Publication title</SortHead><TableHead>Authors</TableHead><TableHead>Category</TableHead>
                <SortHead state={list} column="year">Year</SortHead><SortHead state={list} column="status">Status</SortHead><SortHead state={list} column="created">Created</SortHead><TableHead><span className="sr-only">Actions</span></TableHead>
              </TableRow></TableHeader>
              <TableBody>{rows.map((p) => {
                const names = p.authors.map((a) => a.author.name);
                return (
                  <TableRow key={p.id}>
                    <TableCell className="min-w-64 max-w-md"><Link href={`/admin/publications/${p.id}`} className="line-clamp-2 font-medium hover:text-primary">{p.featured && <Star className="mr-1.5 inline size-3.5 -translate-y-px fill-cyan text-cyan" aria-label="Featured" />}{p.title}</Link></TableCell>
                    <TableCell className="min-w-40 text-muted-foreground">{names.slice(0, 2).join(", ") || "None"}{names.length > 2 && ` and ${names.length - 2} more`}</TableCell>
                    <TableCell className="min-w-36 text-muted-foreground">{p.areas.map((a) => a.name).join(", ") || "None"}</TableCell>
                    <TableCell className="tabular-nums">{p.publicationYear}</TableCell>
                    <TableCell><PublicationStatusBadge status={p.status} /></TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(p.createdAt, false)}</TableCell>
                    <TableCell className="text-right"><RowActions label={p.title} viewHref={p.status === "PUBLISHED" ? `/publications/${p.slug}` : `/admin/publications/${p.id}/preview`} editHref={`/admin/publications/${p.id}`} actions={actionsFor(p)} /></TableCell>
                  </TableRow>
                );
              })}</TableBody>
            </Table>
            <ListFooter state={list} total={total} />
          </>
        ) : (
          <ListEmpty icon={BookOpen} filtered={Boolean(list.q || status || type || area)} title="No publications yet"><p>Add the lab&apos;s first paper. Save it as a draft now and publish when it is ready.</p><Link href="/admin/publications/new" className={`${buttonVariants({ size: "sm" })} mt-4`}>Add a publication</Link></ListEmpty>
        )}
      </Card>
    </>
  );
}
