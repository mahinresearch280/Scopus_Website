"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useForm, type FieldPath } from "react-hook-form";
import { sendContactMessage } from "@/actions/contact";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ContactEmailDelivery } from "@/lib/contact-email";
import { contactSchema, type ContactInput } from "@/lib/validations/content";

const EMPTY = { name: "", email: "", subject: "", message: "", website: "", startedAt: 0 };

export function ContactForm({ initialSubject = "" }: { initialSubject?: string }) {
  const [sent, setSent] = useState(false);
  const [delivery, setDelivery] = useState<ContactEmailDelivery>();
  const form = useForm<ContactInput>({ resolver: zodResolver(contactSchema, undefined, { raw: true }), defaultValues: { ...EMPTY, subject: initialSubject } });
  const { errors, isSubmitting } = form.formState;
  useEffect(() => form.setValue("startedAt", Date.now()), [form, sent]);

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await sendContactMessage(values)
      .catch(() => ({ ok: false as const, error: "Your message did not reach us. Check your connection and try again.", fieldErrors: undefined }));
    if (result.ok) {
      form.reset(EMPTY);
      setDelivery(result.data);
      setSent(true);
      return;
    }
    for (const [name, message] of Object.entries(result.fieldErrors ?? {})) form.setError(name as FieldPath<ContactInput>, { message });
    form.setError("root", { message: result.error });
  });

  if (sent) {
    return (
      <div role="status" className="rounded-xl border bg-card p-8 shadow-card">
        <CheckCircle2 className="size-8 text-success" aria-hidden />
        <h2 className="mt-4 text-xl font-semibold">Message received</h2>
        <p className="mt-2 text-muted-foreground">
          {!delivery?.enabled && "Your message was saved. Email notifications and confirmations are not configured yet."}
          {delivery?.enabled && delivery.labNotified && delivery.senderAcknowledged && "Your message was saved, the lab inbox was notified, and a confirmation was sent to you."}
          {delivery?.enabled && delivery.labNotified && !delivery.senderAcknowledged && "Your message was saved and the lab inbox was notified, but we could not send you a confirmation email."}
          {delivery?.enabled && !delivery.labNotified && delivery.senderAcknowledged && "Your message was saved and a confirmation was sent, but the lab notification could not be delivered. The administrators can still review it in Admin > Messages."}
          {delivery?.enabled && !delivery.labNotified && !delivery.senderAcknowledged && "Your message was saved, but email delivery failed. The administrators can still review it in Admin > Messages."}
        </p>
        <Button variant="outline" className="mt-6" onClick={() => { setSent(false); setDelivery(undefined); }}>Send another message</Button>
      </div>
    );
  }

  const field = (name: "name" | "email" | "subject" | "message", label: string, control: (props: object) => ReactNode) => {
    const error = errors[name]?.message;
    return (
      <div className="grid content-start gap-2">
        <Label htmlFor={`contact-${name}`}>{label}</Label>
        {control({ id: `contact-${name}`, "aria-invalid": Boolean(error), "aria-describedby": error ? `contact-${name}-error` : undefined, ...form.register(name) })}
        {error && <p id={`contact-${name}-error`} className="text-sm text-destructive">{error}</p>}
      </div>
    );
  };

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5 rounded-xl border bg-card p-6 shadow-card sm:p-8">
      <div className="grid gap-5 sm:grid-cols-2">
        {field("name", "Full name", (p) => <Input autoComplete="name" {...p} />)}
        {field("email", "Email", (p) => <Input type="email" autoComplete="email" {...p} />)}
      </div>
      {field("subject", "Subject", (p) => <Input {...p} />)}
      {field("message", "Message", (p) => <Textarea rows={7} {...p} />)}
      <div className="absolute -left-[9999px]" aria-hidden><label>Leave this empty<input tabIndex={-1} autoComplete="off" {...form.register("website")} /></label></div>
      {errors.root && <p role="alert" className="rounded-md bg-destructive/8 px-4 py-3 text-sm text-destructive">{errors.root.message}</p>}
      <Button type="submit" size="lg" pending={isSubmitting} className="justify-self-start">Send message</Button>
    </form>
  );
}
