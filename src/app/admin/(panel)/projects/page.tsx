import { FolderKanban, Plus } from "lucide-react";
import Link from "next/link";
import { deleteProject, setProjectPublished, setProjectStatus } from "@/actions/projects";
import { ListEmpty, ListFooter, PER_PAGE, readList, SortHead } from "@/components/admin/list-parts";
import { ListToolbar } from "@/components/admin/list-toolbar";
import { PageTitle } from "@/components/admin/page-title";
import { RowActions } from "@/components/admin/row-actions";
import { PublishedBadge } from "@/components/admin/status-badges";
import { ProjectStatusBadge } from "@/components/public/cards";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ProjectStatus } from "@/generated/prisma/enums";
import { requireAdmin } from "@/lib/auth/guard";
import { formatDate, PROJECT_STATUS_LABELS } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { enumValue } from "@/lib/utils";

export const metadata = { title: "Projects" };
const ICON = { PLANNED: "planned", ONGOING: "ongoing", COMPLETED: "done" } as const;

export default async function ProjectsAdminPage({ searchParams }: PageProps<"/admin/projects">) {
  await requireAdmin("content:manage");
  const list = readList(await searchParams, ["title", "status", "start", "created"], "created.desc");
  const status = enumValue(ProjectStatus, list.get("status"));
  const visible = list.get("visible");
  const where = {
    ...(list.q ? { OR: [{ title: { contains: list.q } }, { summary: { contains: list.q } }] } : {}), ...(status ? { status } : {}),
    ...(visible === "published" || visible === "draft" ? { published: visible === "published" } : {}),
  };
  const orderBy = list.key === "start" ? { startDate: { sort: list.dir, nulls: "last" as const } } : { [{ title: "title", status: "status", created: "createdAt" }[list.key]]: list.dir };
  const [total, rows] = await Promise.all([
    prisma.project.count({ where }),
    prisma.project.findMany({ where, orderBy: [orderBy, { id: "asc" }], skip: (list.page - 1) * PER_PAGE, take: PER_PAGE, include: { members: { orderBy: { position: "asc" }, select: { teamMember: { select: { name: true } } } } } }),
  ]);
  return (
    <>
      <PageTitle title="Projects"><Link href="/admin/projects/new" className={buttonVariants()}><Plus />New project</Link></PageTitle>
      <Card className="overflow-hidden">
        <ListToolbar placeholder="Search projects" filters={[
          { name: "status", label: "Any project status", options: Object.values(ProjectStatus).map((v) => ({ value: v, label: PROJECT_STATUS_LABELS[v] })) },
          { name: "visible", label: "Published or draft", options: [{ value: "published", label: "Published" }, { value: "draft", label: "Draft" }] },
        ]} />
        {rows.length ? (
          <>
            <Table>
              <TableHeader><TableRow className="hover:bg-transparent"><SortHead state={list} column="title">Title</SortHead><TableHead>Team</TableHead><SortHead state={list} column="status">Project status</SortHead><SortHead state={list} column="start">Start date</SortHead><TableHead>Website</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
              <TableBody>{rows.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="min-w-56"><Link href={`/admin/projects/${p.id}`} className="font-medium hover:text-primary">{p.title}</Link></TableCell>
                  <TableCell className="min-w-40 text-muted-foreground">{p.members.map((m) => m.teamMember.name).join(", ") || "None"}</TableCell>
                  <TableCell><ProjectStatusBadge status={p.status} /></TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(p.startDate, "short") || "Not set"}</TableCell>
                  <TableCell><PublishedBadge published={p.published} /></TableCell>
                  <TableCell className="text-right"><RowActions label={p.title} viewHref={p.published ? `/projects/${p.slug}` : undefined} editHref={`/admin/projects/${p.id}`} actions={[
                    p.published ? { label: "Unpublish", icon: "hide", run: setProjectPublished.bind(null, { id: p.id, published: false }), success: "Project unpublished" } : { label: "Publish", icon: "publish", run: setProjectPublished.bind(null, { id: p.id, published: true }), success: "Project published" },
                    ...Object.values(ProjectStatus).filter((s) => s !== p.status).map((s) => ({ label: `Mark as ${PROJECT_STATUS_LABELS[s].toLowerCase()}`, icon: ICON[s], run: setProjectStatus.bind(null, { id: p.id, status: s }), success: `Marked as ${PROJECT_STATUS_LABELS[s].toLowerCase()}` })),
                    { label: "Delete", icon: "delete", run: deleteProject.bind(null, { id: p.id }), success: "Project deleted", confirm: { title: "Delete this project?", description: `“${p.title}” will be deleted permanently. Linked publications and team members are kept.` } },
                  ]} /></TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
            <ListFooter state={list} total={total} />
          </>
        ) : <ListEmpty icon={FolderKanban} filtered={Boolean(list.q || status || visible)} title="No projects yet">Add a project to show what the lab is working on.</ListEmpty>}
      </Card>
    </>
  );
}
