import { PageTitle } from "@/components/admin/page-title";
import { CreateUserButton, UserRowActions } from "@/components/admin/user-dialogs";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth/guard";
import { formatDateTime, ROLE_LABELS } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Admin users" };

export default async function UsersPage() {
  const admin = await requireAdmin("users:manage");
  const users = await prisma.admin.findMany({ orderBy: [{ role: "asc" }, { name: "asc" }], select: { id: true, name: true, email: true, role: true, isActive: true, lastLoginAt: true } });
  return (
    <>
      <PageTitle title="Admin users" description="People who can sign in here. Admins manage content and messages; super admins can also change settings, users and see the activity log."><CreateUserButton /></PageTitle>
      <Card className="overflow-hidden">
        <Table>
          <TableHeader><TableRow className="hover:bg-transparent"><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead><TableHead>Last sign-in</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
          <TableBody>{users.map(({ lastLoginAt, ...u }) => (
            <TableRow key={u.id}>
              <TableCell className="whitespace-nowrap font-medium">{u.name}{u.id === admin.id && <span className="ml-2 font-normal text-muted-foreground">(you)</span>}</TableCell>
              <TableCell className="text-muted-foreground">{u.email}</TableCell>
              <TableCell><Badge variant={u.role === "SUPER_ADMIN" ? "info" : "neutral"}>{ROLE_LABELS[u.role]}</Badge></TableCell>
              <TableCell><Badge variant={u.isActive ? "success" : "neutral"}>{u.isActive ? "Active" : "Inactive"}</Badge></TableCell>
              <TableCell className="whitespace-nowrap text-muted-foreground">{lastLoginAt ? formatDateTime(lastLoginAt) : "Never"}</TableCell>
              <TableCell><UserRowActions user={u} isSelf={u.id === admin.id} /></TableCell>
            </TableRow>
          ))}</TableBody>
        </Table>
      </Card>
    </>
  );
}
