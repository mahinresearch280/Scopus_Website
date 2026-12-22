"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { createConference, updateConference } from "@/actions/conferences";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConferenceRank } from "@/generated/prisma/enums";
import { enumValue } from "@/lib/utils";
import type { ConferenceInput } from "@/lib/validations/recruitment";
import type { ActionResult } from "@/lib/action-result";

interface ConferenceValues {
  name: string;
  slug: string;
  trackName: string;
  rank: ConferenceRank;
  officialUrl: string;
  location: string;
  conferenceStartDate: string;
  conferenceEndDate: string;
  enrollmentDeadlineAt: string;
  abstractDeadlineAt: string;
  paperDeadlineAt: string;
  commitDeadlineAt: string;
  notificationAt: string;
  pageLimit: string;
  fee: string;
  reviewType: string;
  criteria: string;
  submissionNotes: string;
  lastVerifiedAt: string;
  areaIds: string[];
  published: boolean;
}

interface Option { id: string; name: string }

export function ConferenceForm({ id, values, areas }: { id?: string; values: ConferenceValues; areas: Option[] }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError("");
    setFieldErrors({});
    const formData = new FormData(event.currentTarget);
    const rank = enumValue(ConferenceRank, String(formData.get("rank") ?? ""));
    if (!rank) {
      setError("Choose a valid conference rank.");
      setPending(false);
      return;
    }
    const text = (name: string) => {
      const value = formData.get(name);
      return typeof value === "string" ? value : "";
    };
    const input: ConferenceInput = {
      name: text("name"),
      slug: text("slug"),
      trackName: text("trackName"),
      rank,
      officialUrl: text("officialUrl"),
      location: text("location"),
      conferenceStartDate: text("conferenceStartDate"),
      conferenceEndDate: text("conferenceEndDate"),
      enrollmentDeadlineAt: text("enrollmentDeadlineAt"),
      abstractDeadlineAt: text("abstractDeadlineAt"),
      paperDeadlineAt: text("paperDeadlineAt"),
      commitDeadlineAt: text("commitDeadlineAt"),
      notificationAt: text("notificationAt"),
      pageLimit: text("pageLimit"),
      fee: text("fee"),
      reviewType: text("reviewType"),
      criteria: text("criteria"),
      submissionNotes: text("submissionNotes"),
      lastVerifiedAt: text("lastVerifiedAt"),
      areaIds: formData.getAll("areaIds").filter((value): value is string => typeof value === "string"),
      published: formData.get("published") === "on",
    };
    const payload = { values: input, officialCallVerified: formData.get("officialCallVerified") === "on" };
    let result: ActionResult<{ id: string }>;
    try {
      result = id
        ? await updateConference({ id, ...payload })
        : await createConference(payload);
    } catch {
      setError("The conference could not be saved. Check your connection and try again.");
      setPending(false);
      return;
    }
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      setFieldErrors(Object.fromEntries(Object.entries(result.fieldErrors ?? {}).map(([key, value]) => [key.replace(/^values\./, ""), value])));
      return;
    }
    router.push(`/admin/conferences/${result.data.id}`);
    router.refresh();
  };

  const field = (name: string, label: string, control: (props: object) => ReactNode) => {
    const value = values[name as keyof ConferenceValues];
    return (
      <div className="grid gap-2">
        <Label htmlFor={`conference-${name}`}>{label}</Label>
        {control({
          id: `conference-${name}`,
          name,
          ...(typeof value === "string" ? { defaultValue: value } : {}),
          "aria-invalid": Boolean(fieldErrors[name]),
          "aria-describedby": fieldErrors[name] ? `conference-${name}-error` : undefined,
        })}
        {fieldErrors[name] && <p id={`conference-${name}-error`} className="text-sm text-destructive">{fieldErrors[name]}</p>}
      </div>
    );
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="grid gap-5">
        <Card><CardContent className="grid gap-5">
          <h2 className="font-semibold">Conference information</h2>
          {field("name", "Conference name", (props) => <Input required {...props} />)}
          {field("slug", "URL slug", (props) => <Input placeholder="Generated from the conference name if blank" {...props} />)}
          {field("trackName", "Track (optional)", (props) => <Input {...props} />)}
          {field("officialUrl", "Official call URL", (props) => <Input type="url" required {...props} />)}
          <div className="grid gap-5 sm:grid-cols-2">
            {field("rank", "CORE rank", (props) => (
              <NativeSelect defaultValue={values.rank} {...props}>
                <option value="A_STAR">A*</option>
                <option value="A">A</option>
              </NativeSelect>
            ))}
            {field("location", "Location", (props) => <Input {...props} />)}
            {field("conferenceStartDate", "Conference dates", (props) => <Input placeholder="e.g. Aug 7–13, 2027" {...props} />)}
            {field("conferenceEndDate", "Additional date details (optional)", (props) => <Input {...props} />)}
          </div>
          <div>
            <p className="mb-3 text-sm font-medium">Relevant research areas</p>
            {fieldErrors.areaIds && <p role="alert" className="mb-2 text-sm text-destructive">{fieldErrors.areaIds}</p>}
            <div className="grid gap-2 sm:grid-cols-2">
              {areas.map((area) => (
                <label key={area.id} className="flex items-start gap-2 text-sm">
                  <input type="checkbox" name="areaIds" value={area.id} defaultChecked={values.areaIds.includes(area.id)} className="mt-1 size-4 accent-primary" />
                  <span>{area.name}</span>
                </label>
              ))}
            </div>
          </div>
        </CardContent></Card>
        <Card><CardContent className="grid gap-5">
          <h2 className="font-semibold">Deadlines (Anywhere on Earth, UTC−12)</h2>
          <p className="text-sm text-muted-foreground">Enter the official calendar date. The system stores 23:59 AoE and shows the matching Asia/Dhaka time.</p>
          <div className="grid gap-5 sm:grid-cols-2">
            {field("enrollmentDeadlineAt", "Submission enrollment deadline", (props) => <Input type="date" {...props} />)}
            {field("abstractDeadlineAt", "Abstract deadline", (props) => <Input type="date" {...props} />)}
            {field("paperDeadlineAt", "Paper deadline", (props) => <Input type="date" {...props} />)}
            {field("commitDeadlineAt", "Commit deadline", (props) => <Input type="date" {...props} />)}
            {field("notificationAt", "Notification date", (props) => <Input type="date" {...props} />)}
          </div>
        </CardContent></Card>
        <Card><CardContent className="grid gap-5">
          <h2 className="font-semibold">Submission details</h2>
          {field("pageLimit", "Page limit", (props) => <Input placeholder="TBA if not verified" {...props} />)}
          {field("fee", "Fee", (props) => <Input placeholder="TBA if not verified" {...props} />)}
          {field("reviewType", "Review type", (props) => <Input placeholder="TBA if not verified" {...props} />)}
          {field("criteria", "Evaluation criteria", (props) => <Textarea rows={4} {...props} />)}
          {field("submissionNotes", "Other verified notes", (props) => <Textarea rows={5} {...props} />)}
        </CardContent></Card>
      </div>

      <div className="grid content-start gap-5">
        <Card><CardContent className="grid gap-4">
          <h2 className="font-semibold">Publishing</h2>
          {field("lastVerifiedAt", "Official page last verified", (props) => <Input type="date" {...props} />)}
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="published" defaultChecked={values.published} className="mt-1 size-4 accent-primary" />
            <span>Published on /conferences</span>
          </label>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="officialCallVerified" className="mt-1 size-4 accent-primary" />
            <span>I re-checked this official call and verified the information above.</span>
          </label>
          {fieldErrors.officialCallVerified && <p role="alert" className="text-sm text-destructive">{fieldErrors.officialCallVerified}</p>}
          <p className="text-xs leading-relaxed text-muted-foreground">Use TBA for anything that is not confirmed on the official site. Re-check the official link before every publish or update.</p>
        </CardContent></Card>
        {error && <p role="alert" className="rounded-md bg-destructive/8 px-4 py-3 text-sm text-destructive">{error}</p>}
        <Button type="submit" pending={pending}>{id ? "Save conference" : "Create conference"}</Button>
      </div>
    </form>
  );
}
