"use client";

import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { get, useFieldArray, useFormContext } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";
import type { PublicationInput } from "@/lib/validations/publication";

export interface PersonOption { id: string; name: string; affiliation: string | null }

/** Ordered author list mixing lab members, co-authors from earlier papers and new names. */
export function AuthorFields({ members, coauthors }: { members: PersonOption[]; coauthors: PersonOption[] }) {
  const { control, register, formState: { errors } } = useFormContext<PublicationInput>();
  const { fields, append, remove, swap } = useFieldArray({ control, name: "authors", keyName: "key" });
  const usedMembers = new Set(fields.map((f) => f.teamMemberId));
  const usedAuthors = new Set(fields.map((f) => f.authorId));
  const authorErrors = get(errors, "authors") as { message?: string; root?: { message?: string } } | undefined;
  const listError = authorErrors?.root?.message ?? authorErrors?.message;

  return (
    <div className="grid gap-4" data-invalid={listError ? "" : undefined}>
      {fields.length > 0 && (
        <ol className="grid gap-3">
          {fields.map((f, i) => {
            const error = (get(errors, `authors.${i}.name`) as { message?: string } | undefined)?.message;
            const isMember = Boolean(f.teamMemberId);
            return (
              <li key={f.key} className="grid gap-x-3 gap-y-2 rounded-lg border bg-background p-3 sm:grid-cols-[1.5rem_minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-start">
                <span className="hidden pt-2.5 text-center text-sm tabular-nums text-muted-foreground sm:block">{i + 1}</span>
                <div className="grid gap-1.5">
                  <Input {...register(`authors.${i}.name`)} readOnly={isMember} aria-label={`Author ${i + 1} name`} aria-invalid={Boolean(error)} placeholder="Full name" className={isMember ? "bg-muted" : undefined} />
                  {error ? <p className="text-sm text-destructive">{error}</p> : <div>{isMember ? <Badge variant="info">Team member</Badge> : f.authorId ? <p className="text-[0.8125rem] text-muted-foreground">Renaming changes this person on all their papers.</p> : null}</div>}
                </div>
                <Input {...register(`authors.${i}.affiliation`)} aria-label={`Author ${i + 1} affiliation`} placeholder="Affiliation on this paper (optional)" />
                <div className="flex gap-0.5">
                  <Button variant="ghost" size="icon" disabled={i === 0} onClick={() => swap(i, i - 1)} aria-label={`Move author ${i + 1} up`}><ArrowUp /></Button>
                  <Button variant="ghost" size="icon" disabled={i === fields.length - 1} onClick={() => swap(i, i + 1)} aria-label={`Move author ${i + 1} down`}><ArrowDown /></Button>
                  <Button variant="ghost" size="icon" onClick={() => remove(i)} aria-label={`Remove author ${i + 1}`}><X /></Button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {listError && <p className="text-sm text-destructive">{listError}</p>}
      <div className="flex flex-wrap gap-2">
        <NativeSelect aria-label="Add a team member" value="" className="w-auto max-w-full" onChange={(e) => {
          const m = members.find((x) => x.id === e.target.value);
          if (m) append({ teamMemberId: m.id, authorId: null, name: m.name, affiliation: m.affiliation ?? "" });
        }}>
          <option value="">Add a team member</option>{members.filter((m) => !usedMembers.has(m.id)).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </NativeSelect>
        {coauthors.length > 0 && (
          <NativeSelect aria-label="Add a previous co-author" value="" className="w-auto max-w-full" onChange={(e) => {
            const a = coauthors.find((x) => x.id === e.target.value);
            if (a) append({ teamMemberId: null, authorId: a.id, name: a.name, affiliation: a.affiliation ?? "" });
          }}>
            <option value="">Add a previous co-author</option>{coauthors.filter((a) => !usedAuthors.has(a.id)).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </NativeSelect>
        )}
        <Button variant="outline" onClick={() => append({ teamMemberId: null, authorId: null, name: "", affiliation: "" })}><Plus />Add external author</Button>
      </div>
    </div>
  );
}
