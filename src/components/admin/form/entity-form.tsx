"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { FormProvider, useForm, type DefaultValues, type FieldValues, type Path, type UseFormReturn } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ActionResult } from "@/lib/action-result";

/** A form validated with the same schema the server uses. `raw` keeps the typed-in values for the server to parse. */
export function useZodForm<V extends FieldValues>(schema: z.ZodType<unknown, V>, defaultValues: DefaultValues<V>) {
  const form = useForm<V>({ resolver: zodResolver(schema as never, undefined, { raw: true }) as never, defaultValues });
  const dirty = form.formState.isDirty && !form.formState.isSubmitSuccessful;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  return form;
}

const scrollToError = () => setTimeout(() => {
  const el = document.querySelector<HTMLElement>("[data-invalid], [aria-invalid=true]");
  el?.scrollIntoView({ block: "center", behavior: "smooth" });
  (el?.matches("input,select,textarea") ? el : el?.querySelector<HTMLElement>("input,select,textarea,[contenteditable]"))?.focus({ preventScroll: true });
}, 50);

/** Run a save action and show its result: a toast either way, and errors beside their fields. */
export async function submitWith<V extends FieldValues, R>(form: UseFormReturn<V>, run: (values: V) => Promise<ActionResult<R>>, onSaved: (data: R) => void) {
  await form.handleSubmit(async (values) => {
    const result = await run(values).catch((): ActionResult<R> => ({ ok: false, error: "The server could not be reached. Your changes are still here; try again." }));
    if (result.ok) return onSaved(result.data);
    for (const [name, message] of Object.entries(result.fieldErrors ?? {})) form.setError(name.replace(/^values\./, "") as Path<V>, { message });
    // Mark the submit as failed so the unsaved-changes warning stays on.
    form.setError("root.server" as Path<V>, { message: result.error });
    toast.error(result.error);
    scrollToError();
  }, () => {
    toast.error("Some fields need attention.");
    scrollToError();
  })();
}

interface EntityFormProps<V extends FieldValues> {
  form: UseFormReturn<V>;
  save: (values: V) => Promise<ActionResult<{ id: string }>>;
  isNew: boolean;
  noun: string;
  backHref: string;
  side: ReactNode;
  children: ReactNode;
}

/** Two-column editor used for research areas, projects, team members and announcements. */
export function EntityForm<V extends FieldValues>({ form, save, isNew, noun, backHref, side, children }: EntityFormProps<V>) {
  const router = useRouter();
  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submitWith(form, save, () => {
            toast.success(isNew ? `${noun} created` : "Changes saved");
            router.push(backHref);
            router.refresh();
          });
        }}
      >
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="grid min-w-0 content-start gap-6">{children}</div>
          <div className="grid content-start gap-6">{side}</div>
        </div>
        <FormBar>
          <Button variant="outline" asChild><Link href={backHref}>Cancel</Link></Button>
          <Button type="submit" pending={form.formState.isSubmitting}>{isNew ? `Create ${noun.toLowerCase()}` : "Save changes"}</Button>
        </FormBar>
      </form>
    </FormProvider>
  );
}

export function FormBar({ children }: { children: ReactNode }) {
  return <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex flex-wrap justify-end gap-2 border-t bg-card/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">{children}</div>;
}

export function FormSection({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return <Card><CardHeader><CardTitle>{title}</CardTitle>{description && <CardDescription>{description}</CardDescription>}</CardHeader><CardContent className="grid gap-5">{children}</CardContent></Card>;
}
