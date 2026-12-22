import { Megaphone, Plus, Star } from "lucide-react";
import Link from "next/link";
import { deleteAnnouncement, setAnnouncementFeatured, setAnnouncementPublished } from "@/actions/announcements";
import { ListEmpty, ListFooter, PER_PAGE, readList, SortHead } from "@/components/admin/list-parts";
import { ListToolbar } from "@/components/admin/list-toolbar";
import { PageTitle } from "@/components/admin/page-title";
import { RowActions } from "@/components/admin/row-actions";
import { PublishedBadge } from "@/components/admin/status-badges";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth/guard";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Announcements" };

export default async function AnnouncementsAdminPage({ searchParams }: PageProps<"/admin/announcements">) {
  await requireAdmin("content:manage");
  const list = readList(await searchParams, ["title", "date", "created"], "created.desc");
  const state = list.get("status");
  const where = {
    ...(list.q ? { OR: [{ title: { contains: list.q } }, { category: { contains: list.q } }, { content: { contains: list.q } }] } : {}),
    ...(state === "published" || state === "draft" ? { published: state === "published" } : {}),
  };
  const orderBy = list.key === "date" ? { publishedAt: { sort: list.dir, nulls: "last" as const } } : { [list.key === "title" ? "title" : "createdAt"]: list.dir };
  const [total, rows] = await Promise.all([
    prisma.announcement.count({ where }),
    prisma.announcement.findMany({ where, orderBy: [orderBy, { id: "asc" }], skip: (list.page - 1) * PER_PAGE, take: PER_PAGE }),
  ]);
  return (
    <>
      <PageTitle title="Announcements"><Link href="/admin/announcements/new" className={buttonVariants()}><Plus />New announcement</Link></PageTitle>
      <Card className="overflow-hidden">
        <ListToolbar placeholder="Search announcements" filters={[{ name: "status", label: "Any status", options: [{ value: "published", label: "Published" }, { value: "draft", label: "Draft" }] }]} />
        {rows.length ? (
          <>
            <Table>
              <TableHeader><TableRow className="hover:bg-transparent"><SortHead state={list} column="title">Title</SortHead><TableHead>Category</TableHead><TableHead>Author</TableHead><TableHead>Status</TableHead><SortHead state={list} column="date">Date</SortHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
              <TableBody>{rows.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="min-w-64"><Link href={`/admin/announcements/${a.id}`} className="font-medium hover:text-primary">{a.featured && <Star className="mr-1.5 inline size-3.5 -translate-y-px fill-cyan text-cyan" aria-label="Featured" />}{a.title}</Link></TableCell>
                  <TableCell className="text-muted-foreground">{a.category}</TableCell><TableCell className="text-muted-foreground">{a.authorName}</TableCell>
                  <TableCell><PublishedBadge published={a.published} /></TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(a.publishedAt, "short") || "Not set"}</TableCell>
                  <TableCell className="text-right"><RowActions label={a.title} viewHref={a.published ? `/announcements/${a.slug}` : undefined} editHref={`/admin/announcements/${a.id}`} actions={[
                    a.published ? { label: "Unpublish", icon: "hide", run: setAnnouncementPublished.bind(null, { id: a.id, published: false }), success: "Announcement unpublished" } : { label: "Publish", icon: "publish", run: setAnnouncementPublished.bind(null, { id: a.id, published: true }), success: "Announcement published" },
                    a.featured ? { label: "Stop featuring", icon: "unfeature", run: setAnnouncementFeatured.bind(null, { id: a.id, featured: false }), success: "No longer featured" } : { label: "Feature", icon: "feature", run: setAnnouncementFeatured.bind(null, { id: a.id, featured: true }), success: "Announcement featured" },
                    { label: "Delete", icon: "delete", run: deleteAnnouncement.bind(null, { id: a.id }), success: "Announcement deleted", confirm: { title: "Delete this announcement?", description: `“${a.title}” will be deleted permanently.` } },
                  ]} /></TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
            <ListFooter state={list} total={total} />
          </>
        ) : <ListEmpty icon={Megaphone} filtered={Boolean(list.q || state)} title="No announcements yet">Share news, calls for papers and updates from the lab.</ListEmpty>}
      </Card>
    </>
  );
}
