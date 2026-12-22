import { Mail } from "lucide-react";
import Link from "next/link";
import { deleteMessage, setMessageArchived, setMessageRead } from "@/actions/messages";
import { ListEmpty, ListFooter, PER_PAGE, readList, SortHead } from "@/components/admin/list-parts";
import { ListToolbar } from "@/components/admin/list-toolbar";
import { PageTitle } from "@/components/admin/page-title";
import { RowActions, type RowAction } from "@/components/admin/row-actions";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHeader, TableHead, TableRow } from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth/guard";
import { can } from "@/lib/auth/permissions";
import { formatDateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";

export const metadata = { title: "Contact messages" };

export default async function MessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  const admin = await requireAdmin("messages:manage");
  const list = readList(await searchParams, ["date", "name"], "date.desc");
  const view = list.get("view");
  const where = {
    ...(view === "archived" ? { archivedAt: { not: null } } : { archivedAt: null }),
    ...(view === "unread" ? { isRead: false } : view === "read" ? { isRead: true } : {}),
    ...(list.q ? { OR: [{ subject: { contains: list.q } }, { name: { contains: list.q } }, { email: { contains: list.q } }, { message: { contains: list.q } }] } : {}),
  };
  const [total, rows] = await Promise.all([
    prisma.contactMessage.count({ where }),
    prisma.contactMessage.findMany({ where, orderBy: { [list.key === "name" ? "name" : "createdAt"]: list.dir }, skip: (list.page - 1) * PER_PAGE, take: PER_PAGE }),
  ]);
  const actionsFor = (m: (typeof rows)[number]): RowAction[] => [
    m.isRead ? { label: "Mark as unread", icon: "unread", run: setMessageRead.bind(null, { id: m.id, isRead: false }), success: "Marked as unread" } : { label: "Mark as read", icon: "read", run: setMessageRead.bind(null, { id: m.id, isRead: true }), success: "Marked as read" },
    m.archivedAt ? { label: "Move to inbox", icon: "restore", run: setMessageArchived.bind(null, { id: m.id, archived: false }), success: "Moved to inbox" } : { label: "Archive", icon: "archive", run: setMessageArchived.bind(null, { id: m.id, archived: true }), success: "Message archived" },
    ...(can(admin.role, "messages:delete") ? [{ label: "Delete", icon: "delete", run: deleteMessage.bind(null, { id: m.id }), success: "Message deleted", confirm: { title: "Delete this message?", description: `The message from ${m.name} will be deleted permanently.` } }] : []),
  ];
  return (
    <>
      <PageTitle title="Contact messages" description="Messages sent through the contact form." />
      <Card className="overflow-hidden">
        <ListToolbar placeholder="Search messages" filters={[{ name: "view", label: "Inbox", options: [{ value: "unread", label: "Unread" }, { value: "read", label: "Read" }, { value: "archived", label: "Archived" }] }]} />
        {rows.length ? (
          <>
            <Table>
              <TableHeader><TableRow className="hover:bg-transparent"><SortHead state={list} column="name">From</SortHead><TableHead>Message</TableHead><SortHead state={list} column="date">Received</SortHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow></TableHeader>
              <TableBody>{rows.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="min-w-44"><span className={cn("flex items-center gap-2.5", !m.isRead && "font-semibold")}><span className={cn("size-2 shrink-0 rounded-full", !m.isRead && "bg-primary")} />{m.name}{!m.isRead && <span className="sr-only">(unread)</span>}</span></TableCell>
                  <TableCell className="w-full max-w-0 min-w-64"><Link href={`/admin/messages/${m.id}`} className="block hover:text-primary"><span className={cn("block truncate", !m.isRead && "font-semibold")}>{m.subject}</span><span className="block truncate text-muted-foreground">{m.message}</span></Link></TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{formatDateTime(m.createdAt)}</TableCell>
                  <TableCell className="text-right"><RowActions label={`message from ${m.name}`} viewHref={`/admin/messages/${m.id}`} actions={actionsFor(m)} /></TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
            <ListFooter state={list} total={total} />
          </>
        ) : <ListEmpty icon={Mail} filtered={Boolean(list.q || view)} title="No messages">Messages from the contact form will arrive here.</ListEmpty>}
      </Card>
    </>
  );
}
