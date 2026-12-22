"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { deleteResearchApplication, reviewResearchApplication } from "@/actions/recruitment";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApplicationStatus } from "@/generated/prisma/enums";
import { APPLICATION_STATUS_LABELS } from "@/lib/format";
import { enumValue } from "@/lib/utils";
import type { ActionResult } from "@/lib/action-result";

export function ApplicationReviewForm({
  id,
  initialStatus,
  initialNotes,
}: {
  id: string;
  initialStatus: ApplicationStatus;
  initialNotes: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [notes, setNotes] = useState(initialNotes);
  const [confirmAcceptance, setConfirmAcceptance] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const selected = enumValue(ApplicationStatus, String(data.get("status") ?? ""));
    if (!selected) {
      setError("Choose a valid review status.");
      setPending(false);
      return;
    }
    const result = await reviewResearchApplication({
      id,
      status: selected,
      privateNotes: notes,
      confirmAcceptance,
    }).catch(() => ({ ok: false as const, error: "The application could not be updated." }));
    setPending(false);
    if (!result.ok) setError(result.error);
    else router.refresh();
  };

  const remove = async () => {
    if (!window.confirm("Delete this application and its private CV? This cannot be undone.")) return;
    setPending(true);
    const result: ActionResult<void> = await deleteResearchApplication({ id }).catch(() => ({ ok: false as const, error: "The application could not be deleted." }));
    setPending(false);
    if (!result.ok) setError(result.error);
    else router.push("/admin/applications");
  };

  return (
    <div className="grid gap-5">
      <form onSubmit={save} className="grid gap-4 rounded-xl border bg-card p-5">
        <div className="grid gap-2">
          <Label htmlFor="application-review-status">Review status</Label>
          <select
            id="application-review-status"
            name="status"
            value={status}
            onChange={(event) => {
              const next = enumValue(ApplicationStatus, event.target.value);
              if (next) setStatus(next);
            }}
            className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm"
          >
            {Object.values(ApplicationStatus).map((value) => <option key={value} value={value}>{APPLICATION_STATUS_LABELS[value]}</option>)}
          </select>
        </div>
        {status === "ACCEPTED" && (
          <label className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/5 p-4 text-sm">
            <input type="checkbox" checked={confirmAcceptance} onChange={(event) => setConfirmAcceptance(event.target.checked)} className="mt-1 size-4 accent-primary" />
            <span>I confirm acceptance. Saving this status will mark the corresponding authorship position as filled.</span>
          </label>
        )}
        <div className="grid gap-2">
          <Label htmlFor="application-private-notes">Private admin notes</Label>
          <Textarea id="application-private-notes" rows={6} maxLength={5000} value={notes} onChange={(event) => setNotes(event.target.value)} />
          <p className="text-xs text-muted-foreground">Visible only to signed-in administrators.</p>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" pending={pending} className="justify-self-start">Save review</Button>
      </form>
      <Button type="button" variant="destructive" pending={pending} onClick={remove} className="justify-self-start">Delete application and CV</Button>
    </div>
  );
}
