"use client";

import { useEffect, useRef } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { slugify } from "@/lib/slug";
import { TextField } from "./fields";

/** Follows the title while creating, until the address is edited by hand. Existing addresses never change on their own. */
export function SlugField({ from, prefix, isNew }: { from: string; prefix: string; isNew: boolean }) {
  const { setValue, getFieldState } = useFormContext();
  const source = useWatch({ name: from }) as string;
  const last = useRef("");
  const current = useWatch({ name: "slug" }) as string;
  useEffect(() => {
    if (!isNew || (current && current !== last.current)) return;
    const next = slugify(source ?? "");
    last.current = next;
    if (next !== current) setValue("slug", next, { shouldValidate: Boolean(getFieldState("slug").error) });
    // Only react to the title; `current` is read to detect manual edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, isNew]);
  return <TextField name="slug" label="URL" spellCheck={false} help={isNew ? `${prefix}/${current || "…"}` : `${prefix}/${current || "…"}. Changing this breaks links people already have.`} />;
}
