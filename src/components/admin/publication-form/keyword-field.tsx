"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { Input } from "@/components/ui/input";
import type { PublicationInput } from "@/lib/validations/publication";
import { FieldFrame, useField } from "../form/fields";

export function KeywordField() {
  const { id, error } = useField("keywords");
  const { control, setValue } = useFormContext<PublicationInput>();
  const keywords = useWatch({ control, name: "keywords" }) ?? [];
  const [draft, setDraft] = useState("");

  function add(text: string) {
    const known = new Set(keywords.map((k) => k.toLowerCase()));
    const fresh = text.split(/[,;\n]/).map((k) => k.trim().slice(0, 60)).filter((k) => k && !known.has(k.toLowerCase()) && known.add(k.toLowerCase()));
    if (fresh.length) setValue("keywords", [...keywords, ...fresh], { shouldDirty: true });
    setDraft("");
  }

  return (
    <FieldFrame id={id} label="Keywords" error={error} help="Press Enter or a comma after each keyword.">
      {keywords.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {keywords.map((k) => (
            <li key={k} className="inline-flex items-center gap-1 rounded-sm bg-accent py-0.5 pl-2 pr-1 text-sm text-royal-deep">
              {k}<button type="button" aria-label={`Remove ${k}`} className="rounded-sm p-0.5 hover:bg-royal/15" onClick={() => setValue("keywords", keywords.filter((x) => x !== k), { shouldDirty: true })}><X className="size-3.5" /></button>
            </li>
          ))}
        </ul>
      )}
      <Input
        id={id} value={draft} aria-describedby={`${id}-note`} onBlur={() => add(draft)}
        onChange={(e) => (/[,;\n]/.test(e.target.value) ? add(e.target.value) : setDraft(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === "Enter") { e.preventDefault(); add(draft); }
          if (e.key === "Backspace" && !draft && keywords.length) setValue("keywords", keywords.slice(0, -1), { shouldDirty: true });
        }}
      />
    </FieldFrame>
  );
}
