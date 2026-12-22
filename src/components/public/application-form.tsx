"use client";

import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { submitResearchApplication } from "@/actions/applications";
import type { ApplicationEmailDelivery } from "@/lib/contact-email";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionResult } from "@/lib/action-result";

interface PositionOption {
  id: string;
  number: number;
  responsibility: string | null;
}

export function ApplicationForm({ projectId, projectTitle, positions }: { projectId: string; projectTitle: string; positions: PositionOption[] }) {
  const [delivery, setDelivery] = useState<ApplicationEmailDelivery>();
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [startedAt] = useState(() => Date.now());
  const [motivation, setMotivation] = useState("");

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    setSubmitting(true);
    let result: ActionResult<ApplicationEmailDelivery>;
    try {
      result = await submitResearchApplication(new FormData(event.currentTarget));
    } catch {
      setError("Your application could not be submitted. Check your connection and try again.");
      setSubmitting(false);
      return;
    }
    setSubmitting(false);
    if (result.ok) {
      setDelivery(result.data);
      return;
    }
    setError(result.error);
    setFieldErrors(result.fieldErrors ?? {});
  };

  if (delivery) {
    return (
      <div role="status" className="rounded-2xl border bg-card p-6 shadow-card sm:p-8">
        <CheckCircle2 className="size-8 text-success" aria-hidden />
        <h3 className="mt-4 text-xl font-semibold">Application received</h3>
        <p className="mt-2 leading-relaxed text-muted-foreground">
          {delivery.sent && "Your application was saved and a confirmation email was sent."}
          {!delivery.enabled && "Your application was saved. Email confirmation is not configured, so this page is your confirmation."}
          {delivery.enabled && !delivery.sent && "Your application was saved, but the confirmation email could not be sent."}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">Submitting an application or being selected does not guarantee authorship; authorship depends on real contribution.</p>
      </div>
    );
  }

  const issue = (name: string) => fieldErrors[name];
  const controlProps = (name: string) => ({
    id: `application-${name}`,
    name,
    "aria-invalid": Boolean(issue(name)),
    "aria-describedby": issue(name) ? `application-${name}-error` : undefined,
  });
  const field = (name: string, label: string, control: (props: object) => ReactNode, required = false) => (
    <div className="grid content-start gap-2">
      <Label htmlFor={`application-${name}`}>{label}{required && <span aria-hidden="true"> *</span>}</Label>
      {control(controlProps(name))}
      {issue(name) && <p id={`application-${name}-error`} className="text-sm text-destructive">{issue(name)}</p>}
    </div>
  );
  const wordCount = motivation.trim() ? motivation.trim().split(/\s+/).length : 0;

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5 rounded-2xl border bg-card p-6 shadow-card sm:p-8">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="startedAt" value={startedAt} />
      <div className="absolute -left-[9999px]" aria-hidden="true">
        <label>Leave this field empty<input tabIndex={-1} autoComplete="off" name="website" /></label>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="application-selected-project">Chosen project</Label>
        <Input id="application-selected-project" value={projectTitle} readOnly aria-readonly="true" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        {field("name", "Full name", (props) => <Input autoComplete="name" required {...props} />, true)}
        {field("email", "Email address", (props) => <Input type="email" autoComplete="email" required {...props} />, true)}
        {field("phone", "Phone (optional)", (props) => <Input type="tel" autoComplete="tel" {...props} />)}
        {field("institution", "Institution", (props) => <Input autoComplete="organization" required {...props} />, true)}
        {field("department", "Department", (props) => <Input required {...props} />, true)}
        {field("academicYear", "Year of study", (props) => <Input required {...props} />, true)}
        {field("positionId", "Position", (props) => (
          <NativeSelect required defaultValue="" {...props}>
            <option value="" disabled>Choose an open position</option>
            {positions.map((position) => (
              <option key={position.id} value={position.id}>
                Position {position.number}{position.responsibility ? ` — ${position.responsibility}` : ""}
              </option>
            ))}
          </NativeSelect>
        ), true)}
        {field("weeklyHours", "Hours available per week", (props) => <Input type="number" min={1} max={168} step={1} required {...props} />, true)}
      </div>
      {field("skills", "Relevant skills and experience", (props) => <Textarea rows={3} required {...props} />, true)}
      <div className="grid content-start gap-2">
        <Label htmlFor="application-motivation">Motivation <span aria-hidden="true">*</span></Label>
        <Textarea
          id="application-motivation"
          name="motivation"
          rows={5}
          maxLength={3000}
          required
          value={motivation}
          onChange={(event) => setMotivation(event.target.value)}
          aria-invalid={Boolean(issue("motivation"))}
          aria-describedby={issue("motivation") ? "application-motivation-error application-motivation-count" : "application-motivation-count"}
        />
        <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
          {issue("motivation") ? <span id="application-motivation-error" className="text-destructive">{issue("motivation")}</span> : <span>Maximum 200 words.</span>}
          <span id="application-motivation-count" aria-live="polite">{wordCount}/200 words</span>
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        {field("githubUrl", "GitHub profile (optional)", (props) => <Input type="url" autoComplete="url" {...props} />)}
        {field("scholarUrl", "Google Scholar profile (optional)", (props) => <Input type="url" {...props} />)}
      </div>
      <div className="grid content-start gap-2">
        <Label htmlFor="application-cv">CV (PDF, max 5 MB) <span aria-hidden="true">*</span></Label>
        <Input id="application-cv" name="cv" type="file" accept=".pdf,application/pdf" required aria-invalid={Boolean(issue("cv"))} aria-describedby={issue("cv") ? "application-cv-error" : "application-cv-help"} />
        <p id="application-cv-help" className="text-xs text-muted-foreground">Your CV is stored privately and is only available to signed-in administrators.</p>
        {issue("cv") && <p id="application-cv-error" className="text-sm text-destructive">{issue("cv")}</p>}
      </div>
      <div>
        <label className="flex items-start gap-3 text-sm leading-relaxed">
          <input type="checkbox" name="consent" required className="mt-1 size-4 accent-primary" aria-invalid={Boolean(issue("consent"))} />
          <span>I confirm that the information is accurate and consent to the lab using it to review this application. See the <Link className="text-primary underline-offset-4 hover:underline" href="/privacy">Privacy Policy</Link>.</span>
        </label>
        {issue("consent") && <p className="mt-2 text-sm text-destructive">{issue("consent")}</p>}
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">Applying or being selected does not guarantee authorship. Authorship depends on real scholarly contribution. No payment is requested for a position.</p>
      {error && <p role="alert" className="rounded-md bg-destructive/8 px-4 py-3 text-sm text-destructive">{error}</p>}
      <Button type="submit" size="lg" pending={submitting} className="justify-self-start">Submit application</Button>
      <p className="text-xs text-muted-foreground">Fields marked with * are required.</p>
    </form>
  );
}
