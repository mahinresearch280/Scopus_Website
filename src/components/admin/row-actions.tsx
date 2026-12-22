"use client";

import { Archive, ArchiveRestore, CheckCircle2, CircleDot, Clock, Eye, EyeOff, Mail, MailOpen, MoreHorizontal, Pencil, Send, Star, StarOff, Trash2, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { ActionResult } from "@/lib/action-result";

const ICONS: Record<string, LucideIcon> = {
  archive: Archive, restore: ArchiveRestore, done: CheckCircle2, ongoing: CircleDot, planned: Clock, hide: EyeOff, publish: Send,
  unread: Mail, read: MailOpen, feature: Star, unfeature: StarOff, delete: Trash2,
};

export interface RowAction {
  label: string;
  icon: keyof typeof ICONS;
  /** A Server Action with its arguments already bound. */
  run: () => Promise<ActionResult>;
  success: string;
  confirm?: { title: string; description: string };
  /** Where to go afterwards, when the current page will no longer exist. */
  then?: string;
}

export function useRunAction() {
  const router = useRouter();
  return async (action: RowAction) => {
    const result = await action.run().catch((): ActionResult => ({ ok: false, error: "The server could not be reached. Check your connection and try again." }));
    if (!result.ok) return void toast.error(result.error);
    toast.success(action.success);
    if (action.then) router.push(action.then);
    router.refresh();
  };
}

/** The "…" menu at the end of a table row. */
export function RowActions({ label, viewHref, editHref, actions }: { label: string; viewHref?: string; editHref?: string; actions: RowAction[] }) {
  const run = useRunAction();
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState<RowAction | null>(null);
  const [open, setOpen] = useState(false);
  const external = viewHref && !viewHref.startsWith("/admin");

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" pending={pending} aria-label={`Actions for ${label}`}>{!pending && <MoreHorizontal />}</Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {viewHref && <DropdownMenuItem asChild><Link href={viewHref} target={external ? "_blank" : undefined}><Eye />View</Link></DropdownMenuItem>}
          {editHref && <DropdownMenuItem asChild><Link href={editHref}><Pencil />Edit</Link></DropdownMenuItem>}
          {(viewHref || editHref) && actions.length > 0 && <DropdownMenuSeparator />}
          {actions.map((a) => {
            const Icon = ICONS[a.icon];
            return (
              <DropdownMenuItem key={a.label} destructive={a.icon === "delete"} onSelect={() => { if (a.confirm) { setConfirming(a); setOpen(true); } else startTransition(() => run(a)); }}>
                <Icon />{a.label}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
      {confirming?.confirm && (
        <ConfirmDialog open={open} onOpenChange={setOpen} title={confirming.confirm.title} description={confirming.confirm.description} confirmLabel={confirming.label} onConfirm={() => run(confirming)} />
      )}
    </>
  );
}

/** The same actions as ordinary buttons, for detail pages. */
export function ActionButtons({ actions }: { actions: RowAction[] }) {
  const run = useRunAction();
  const [busy, setBusy] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<RowAction | null>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      {actions.map((a) => {
        const Icon = ICONS[a.icon];
        return (
          <Button key={a.label} variant="outline" pending={busy === a.label} className={a.icon === "delete" ? "text-destructive" : undefined}
            onClick={async () => { if (a.confirm) { setConfirming(a); setOpen(true); return; } setBusy(a.label); await run(a); setBusy(null); }}>
            {busy !== a.label && <Icon />}{a.label}
          </Button>
        );
      })}
      {confirming?.confirm && <ConfirmDialog open={open} onOpenChange={setOpen} title={confirming.confirm.title} description={confirming.confirm.description} confirmLabel={confirming.label} onConfirm={() => run(confirming)} />}
    </>
  );
}
