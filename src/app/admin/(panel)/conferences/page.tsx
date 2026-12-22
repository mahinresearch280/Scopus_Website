import { Plus } from "lucide-react";
import Link from "next/link";
import { PageTitle } from "@/components/admin/page-title";
import { PublishedBadge } from "@/components/admin/status-badges";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth/guard";
import { formatAoeDate, formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Conferences" };

export default async function ConferencesAdminPage() {
  await requireAdmin("content:manage");
  const conferences = await prisma.conference.findMany({
    orderBy: [{ published: "desc" }, { rank: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      rank: true,
      paperDeadlineAt: true,
      abstractDeadlineAt: true,
      published: true,
      lastVerifiedAt: true,
    },
  });
  return (
    <>
      <PageTitle title="Conferences" description="Only CORE A* and A venues belong here. Verify the official call before publishing; unconfirmed values should remain empty and display as TBA.">
        <Link href="/admin/conferences/new" className={buttonVariants()}><Plus />New conference</Link>
      </PageTitle>
      <Card className="overflow-hidden">
        {conferences.length ? (
          <Table>
            <TableHeader><TableRow className="hover:bg-transparent">
              <TableHead>Conference</TableHead><TableHead>Rank</TableHead><TableHead>Paper deadline</TableHead><TableHead>Last verified</TableHead><TableHead>Website</TableHead>
            </TableRow></TableHeader>
            <TableBody>{conferences.map((conference) => (
              <TableRow key={conference.id}>
                <TableCell className="min-w-52"><Link href={`/admin/conferences/${conference.id}`} className="font-medium hover:text-primary">{conference.name}</Link></TableCell>
                <TableCell><Badge variant="info">{conference.rank === "A_STAR" ? "A*" : "A"}</Badge></TableCell>
                <TableCell className="text-muted-foreground">{conference.paperDeadlineAt ? formatAoeDate(conference.paperDeadlineAt) : conference.abstractDeadlineAt ? formatAoeDate(conference.abstractDeadlineAt) : "TBA"}</TableCell>
                <TableCell className="text-muted-foreground">{formatDate(conference.lastVerifiedAt) || "Not verified"}</TableCell>
                <TableCell><PublishedBadge published={conference.published} /></TableCell>
              </TableRow>
            ))}</TableBody>
          </Table>
        ) : <div className="p-8 text-center text-sm text-muted-foreground">No conference records yet. Add verified records as drafts for review.</div>}
      </Card>
    </>
  );
}
