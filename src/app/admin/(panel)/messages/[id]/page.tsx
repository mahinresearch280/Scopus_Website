import { Reply } from "lucide-react";
import { notFound } from "next/navigation";
import { deleteMessage, setMessageArchived, setMessageRead } from "@/actions/messages";
import { MarkRead } from "@/components/admin/mark-read";
import { PageTitle } from "@/components/admin/page-title";
import { ActionButtons, type RowAction } from "@/components/admin/row-actions";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth/guard";
import { can } from "@/lib/auth/permissions";
import { formatDateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata = { title: "Message" };

export default async function MessagePage({ params }: PageProps<"/admin/messages/[id]">) {
  const admin = await requireAdmin("messages:manage");
  const m = await prisma.contactMessage.findUnique({ where: { id: (await params).id } });
  if (!m) notFound();
  const back = "/admin/messages";
  const actions: RowAction[] = [
    { label: "Mark as unread", icon: "unread", run: setMessageRead.bind(null, { id: m.id, isRead: false }), success: "Marked as unread", then: back },
    m.archivedAt ? { label: "Move to inbox", icon: "restore", run: setMessageArchived.bind(null, { id: m.id, archived: false }), success: "Moved to inbox" } : { label: "Archive", icon: "archive", run: setMessageArchived.bind(null, { id: m.id, archived: true }), success: "Message archived", then: back },
    ...(can(admin.role, "messages:delete") ? [{ label: "Delete", icon: "delete", run: deleteMessage.bind(null, { id: m.id }), success: "Message deleted", then: back, confirm: { title: "Delete this message?", description: `The message from ${m.name} will be deleted permanently.` } }] : []),
  ];
  return (
    <>
      {!m.isRead && <MarkRead id={m.id} />}
      <PageTitle title={m.subject}>
        <ActionButtons actions={actions} />
        <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`} className={buttonVariants()}><Reply />Reply by email</a>
      </PageTitle>
      <Card className="max-w-3xl p-6 sm:p-8">
        <p className="font-semibold">{m.name}</p>
        <p className="text-sm text-muted-foreground"><a href={`mailto:${m.email}`} className="text-primary hover:underline">{m.email}</a>, {formatDateTime(m.createdAt)}</p>
        <p className="mt-6 whitespace-pre-wrap break-words leading-relaxed">{m.message}</p>
      </Card>
    </>
  );
}
