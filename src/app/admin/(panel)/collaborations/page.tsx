import { Plus, UserRoundPlus } from "lucide-react";
import Link from "next/link";
import { PageTitle } from "@/components/admin/page-title";
import { PublishedBadge } from "@/components/admin/status-badges";
import { RecruitmentStatusBadge } from "@/components/public/cards";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth/guard";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Collaboration projects" };

export default async function CollaborationsAdminPage() {
  await requireAdmin("content:manage");
  const projects = await prisma.recruitmentProject.findMany({
    orderBy: [{ researchArea: { displayOrder: "asc" } }, { displayOrder: "asc" }, { title: "asc" }],
    select: {
      id: true,
      slug: true,
      title: true,
      status: true,
      published: true,
      researchArea: { select: { name: true } },
      _count: { select: { positions: true, applications: true } },
    },
  });
  return (
    <>
      <PageTitle title="Collaboration projects" description="Draft titles stay private until all project details and authorship positions are reviewed.">
        <Link href="/admin/conferences" className={buttonVariants({ variant: "outline" })}>Manage conferences</Link>
        <Link href="/admin/collaborations/new" className={buttonVariants()}><Plus />New project</Link>
      </PageTitle>
      <Card className="overflow-hidden">
        {projects.length ? (
          <Table>
            <TableHeader><TableRow className="hover:bg-transparent">
              <TableHead>Project</TableHead><TableHead>Area</TableHead><TableHead>Status</TableHead><TableHead>Positions</TableHead><TableHead>Applications</TableHead><TableHead>Website</TableHead>
            </TableRow></TableHeader>
            <TableBody>{projects.map((project) => (
              <TableRow key={project.id}>
                <TableCell className="min-w-60"><Link href={`/admin/collaborations/${project.id}`} className="font-medium hover:text-primary">{project.title}</Link></TableCell>
                <TableCell className="text-muted-foreground">{project.researchArea.name}</TableCell>
                <TableCell><RecruitmentStatusBadge status={project.status} /></TableCell>
                <TableCell>{project._count.positions}</TableCell>
                <TableCell>{project._count.applications}</TableCell>
                <TableCell><PublishedBadge published={project.published} /></TableCell>
              </TableRow>
            ))}</TableBody>
          </Table>
        ) : (
          <div className="p-8 text-center">
            <UserRoundPlus className="mx-auto size-8 text-muted-foreground" aria-hidden />
            <p className="mt-3 font-medium">No collaboration projects yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Add a project when its research scope is ready.</p>
          </div>
        )}
      </Card>
    </>
  );
}
