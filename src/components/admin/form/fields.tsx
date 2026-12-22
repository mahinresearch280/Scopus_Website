"use client";

import dynamic from "next/dynamic";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Controller, get, useFormContext } from "react-hook-form";
import { Checkbox } from "@/components/ui/checkbox";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

// The editor is large and only runs in the browser, so load it when a form needs it.
const RichTextEditor = dynamic(() => import("../rich-text-editor"), { ssr: false, loading: () => <Skeleton className="h-48" /> });

interface FieldProps { name: string; label: string; help?: ReactNode; required?: boolean; className?: string }

export function useField(name: string) {
  const id = useId();
  const { formState: { errors } } = useFormContext();
  const error = (get(errors, name) as { message?: string } | undefined)?.message;
  return { id, error };
}

export function FieldFrame({ id, label, help, required, error, className, children }: Omit<FieldProps, "name"> & { id: string; error?: string; children: ReactNode }) {
  return (
    <div className={cn("grid content-start gap-2", className)} data-invalid={error ? "" : undefined}>
      <Label htmlFor={id} id={`${id}-label`}>{label}{required && <span className="text-destructive" aria-hidden> *</span>}</Label>
      {children}
      {error ? <p id={`${id}-note`} className="text-sm text-destructive">{error}</p> : help ? <p id={`${id}-note`} className="text-[0.8125rem] leading-relaxed text-muted-foreground">{help}</p> : null}
    </div>
  );
}

function useControl({ name, help, required }: Pick<FieldProps, "name" | "help" | "required">) {
  const { id, error } = useField(name);
  const { register } = useFormContext();
  return { id, error, control: { id, "aria-invalid": Boolean(error), "aria-required": required, "aria-describedby": error || help ? `${id}-note` : undefined, ...register(name) } };
}

export function TextField({ name, label, help, required, className, ...input }: FieldProps & Omit<ComponentProps<"input">, "name">) {
  const { id, error, control } = useControl({ name, help, required });
  return <FieldFrame {...{ id, label, help, required, error, className }}><Input {...input} {...control} /></FieldFrame>;
}

export function TextareaField({ name, label, help, required, className, rows = 4, ...input }: FieldProps & Omit<ComponentProps<"textarea">, "name">) {
  const { id, error, control } = useControl({ name, help, required });
  return <FieldFrame {...{ id, label, help, required, error, className }}><Textarea rows={rows} {...input} {...control} /></FieldFrame>;
}

export function SelectField({ name, label, help, required, className, options }: FieldProps & { options: { value: string; label: string }[] }) {
  const { id, error, control } = useControl({ name, help, required });
  return <FieldFrame {...{ id, label, help, required, error, className }}><NativeSelect {...control}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</NativeSelect></FieldFrame>;
}

export function RichTextField({ name, label, help, required, className }: FieldProps) {
  const { id, error } = useField(name);
  return (
    <FieldFrame {...{ id, label, help, required, error, className }}>
      <Controller name={name} render={({ field }) => (
        <RichTextEditor id={id} value={field.value ?? ""} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(error)} labelledBy={`${id}-label`} describedBy={error || help ? `${id}-note` : undefined} />
      )} />
    </FieldFrame>
  );
}

/** `on` and `off` let a setting stored as text use the same switch. */
export function SwitchField({ name, label, help, on = true, off = false }: FieldProps & { on?: unknown; off?: unknown }) {
  const { id, error } = useField(name);
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="grid gap-0.5"><Label htmlFor={id}>{label}</Label>{(error || help) && <p id={`${id}-note`} className={cn("text-[0.8125rem] leading-relaxed", error ? "text-destructive" : "text-muted-foreground")}>{error ?? help}</p>}</div>
      <Controller name={name} render={({ field }) => <Switch id={id} ref={field.ref} checked={field.value === on} onCheckedChange={(v) => field.onChange(v ? on : off)} onBlur={field.onBlur} aria-describedby={help ? `${id}-note` : undefined} />} />
    </div>
  );
}

export interface PickOption { id: string; label: string; detail?: string }

/** Choose any number of related items, with a search box once the list is long. */
export function PickField({ name, label, help, options, empty }: FieldProps & { options: PickOption[]; empty: string }) {
  const { id, error } = useField(name);
  const [query, setQuery] = useState("");
  const shown = options.filter((o) => `${o.label} ${o.detail ?? ""}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <Controller name={name} render={({ field }) => {
      const chosen: string[] = field.value ?? [];
      return (
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">{label}{chosen.length > 0 && <span className="ml-1.5 font-normal text-muted-foreground">({chosen.length} selected)</span>}</legend>
          {options.length > 8 && <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter this list" aria-label={`Filter ${label}`} className="h-9" />}
          {options.length ? (
            <div className="max-h-80 overflow-y-auto rounded-md border p-1.5">
              {shown.map((o) => (
                <label key={o.id} className="flex cursor-pointer items-start gap-3 rounded-sm px-2 py-1.5 text-sm hover:bg-muted">
                  <Checkbox className="mt-0.5" checked={chosen.includes(o.id)} onCheckedChange={(v) => field.onChange(v ? [...chosen, o.id] : chosen.filter((x) => x !== o.id))} />
                  <span>{o.label}{o.detail && <span className="block text-[0.8125rem] text-muted-foreground">{o.detail}</span>}</span>
                </label>
              ))}
              {!shown.length && <p className="px-2 py-3 text-sm text-muted-foreground">Nothing matches.</p>}
            </div>
          ) : <p className="rounded-md border border-dashed px-3 py-4 text-sm text-muted-foreground">{empty}</p>}
          {(error || help) && <p id={`${id}-note`} className={cn("text-[0.8125rem]", error ? "text-destructive" : "text-muted-foreground")}>{error ?? help}</p>}
        </fieldset>
      );
    }} />
  );
}
