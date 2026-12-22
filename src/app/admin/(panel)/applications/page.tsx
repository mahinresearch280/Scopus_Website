import { FileText } from "lucide-react";
import Link from "next/link";
import { ListEmpty, ListFooter, PER_PAGE, readList } from "@/components/admin/list-parts";
import { ListToolbar } from "@/components/admin/list-toolbar";
import { PageTitle } from "@/components/admin/page-title";
import { ApplicationStatusBadge } from "@/components/admin/status-badges";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ApplicationStatus } from "@/generated/prisma/enums";
import { requireAdmin } from "@/lib/auth/guard";
import { formatDateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { enumValue } from "@/lib/utils";

export const metadata = { title: "Research applications" };

export default async function ApplicationsAdminPage({ searchParams }: PageProps<"/admin/applications">) {
  await requireAdmin("content:manage");
  const list = readList(await searchParams, ["applicant", "project", "status", "created"], "created.desc");
  const status = enumValue(ApplicationStatus, list.get("status"));
  const where = {
    ...(status ? { status } : {}),
    ...(list.q ? {
      OR: [
        { name: { contains: list.q } },
        { email: { contains: list.q } },
        { recruitmentProject: { title: { contains: list.q } } },
      ],
    } : {}),
  };
  const orderBy = list.key === "applicant" ? { name: list.dir } : list.key === "project" ? { recruitmentProject: { title: list.dir } } : list.key === "status" ? { status: list.dir } : { createdAt: list.dir };
  const [total, applications] = await Promise.all([
    prisma.researchApplication.count({ where }),
    prisma.researchApplication.findMany({
      where,
      orderBy: [orderBy, { id: "asc" }],
      skip: (list.page - 1) * PER_PAGE,
      take: PER_PAGE,
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        createdAt: true,
        position: { select: { number: true } },
        recruitmentProject: { select: { title: true } },
      },
    }),
  ]);
  return (
    <>
      <PageTitle title="Research applications" description="Applicant information, CVs, and private review notes are visible only to signed-in administrators." />
      <Card className="overflow-hidden">
        <ListToolbar placeholder="Search applicants or projects" filters={[
          { name: "status", label: "Any review status", options: Object.values(ApplicationStatus).map((value) => ({ value, label: value.replaceAll("_", " ") })) },
        ]} />
        {applications.length ? (
          <>
            <Table>
              <TableHeader><TableRow className="hover:bg-transparent">
                <TableHead>Applicant</TableHead><TableHead>Project / position</TableHead><TableHead>Review status</TableHead><TableHead>Submitted</TableHead>
              </TableRow></TableHeader>
              <TableBody>{applications.map((application) => (
                <TableRow key={application.id}>
                  <TableCell className="min-w-52">
                    <Link href={`/admin/applications/${application.id}`} className="font-medium hover:text-primary">{application.name}</Link>
                    <span className="mt-1 block text-xs text-muted-foreground">{application.email}</span>
                  </TableCell>
                  <TableCell className="min-w-56">
                    <Link href={`/admin/applications/${application.id}`} className="hover:text-primary">{application.recruitmentProject.title}</Link>
                    <span className="mt-1 block text-xs text-muted-foreground">Position {application.position.number}</span>
                  </TableCell>
                  <TableCell><ApplicationStatusBadge status={application.status} /></TableCell>
                  <TableCell className="whitespace-nowrap text-sm text-muted-foreground">{formatDateTime(application.createdAt, false)}</TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
            <ListFooter state={list} total={total} />
          </>
        ) : <ListEmpty icon={FileText} filtered={Boolean(list.q || status)} title="No applications found">New applications will appear here for private review.</ListEmpty>}
      </Card>
    </>
  );
}
