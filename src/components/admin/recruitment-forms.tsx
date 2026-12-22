"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import {
  closeRecruitmentProject,
  createAuthorPosition,
  createRecruitmentProject,
  deleteAuthorPosition,
  updateAuthorPosition,
  updateRecruitmentProject,
} from "@/actions/recruitment";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthorshipPositionStatus, RecruitmentStatus } from "@/generated/prisma/enums";
import { RECRUITMENT_STATUS_LABELS } from "@/lib/format";
import { enumValue } from "@/lib/utils";
import type { RecruitmentProjectInput } from "@/lib/validations/recruitment";
import type { ActionResult } from "@/lib/action-result";

interface ProjectValues {
  title: string;
  slug: string;
  researchAreaId: string;
  highlightTasks: string;
  novelty: string;
  methodology: string;
  datasetPlan: string;
  results: string;
  problemSummary: string;
  objectives: string;
  expectedContribution: string;
  requiredSkills: string;
  weeklyHours: string;
  internalDeadlineAt: string;
  recruitmentClosesAt: string;
  status: RecruitmentStatus;
  targetConferenceId: string;
  displayOrder: string;
  published: boolean;
}

interface SelectOption { value: string; label: string }

export function RecruitmentProjectForm({
  id,
  values,
  areas,
  conferences,
}: {
  id?: string;
  values: ProjectValues;
  areas: SelectOption[];
  conferences: SelectOption[];
}) {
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
    const status = enumValue(RecruitmentStatus, String(formData.get("status") ?? ""));
    if (!status) {
      setError("Choose a valid recruitment status.");
      setPending(false);
      return;
    }
    const text = (name: string) => {
      const value = formData.get(name);
      return typeof value === "string" ? value : "";
    };
    const input: RecruitmentProjectInput = {
      title: text("title"),
      slug: text("slug"),
      researchAreaId: text("researchAreaId"),
      highlightTasks: text("highlightTasks"),
      novelty: text("novelty"),
      methodology: text("methodology"),
      datasetPlan: text("datasetPlan"),
      results: text("results"),
      problemSummary: text("problemSummary"),
      objectives: text("objectives"),
      expectedContribution: text("expectedContribution"),
      requiredSkills: text("requiredSkills"),
      weeklyHours: text("weeklyHours"),
      internalDeadlineAt: text("internalDeadlineAt"),
      recruitmentClosesAt: text("recruitmentClosesAt"),
      status,
      targetConferenceId: text("targetConferenceId"),
      displayOrder: Number(text("displayOrder")) || 0,
      published: formData.get("published") === "on",
    };
    let result: ActionResult<{ id: string }>;
    try {
      result = id
        ? await updateRecruitmentProject({ id, values: input })
        : await createRecruitmentProject(input);
    } catch {
      setError("The project could not be saved. Check your connection and try again.");
      setPending(false);
      return;
    }
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      const errors = result.fieldErrors ?? {};
      setFieldErrors(Object.fromEntries(Object.entries(errors).map(([key, value]) => [key.replace(/^values\./, ""), value])));
      return;
    }
    router.push(`/admin/collaborations/${result.data.id}`);
    router.refresh();
  };

  const field = (name: string, label: string, control: (props: object) => ReactNode, required = false) => {
    const defaultValue = values[name as keyof ProjectValues];
    return (
      <div className="grid gap-2">
        <Label htmlFor={`recruitment-${name}`}>{label}{required && <span aria-hidden="true"> *</span>}</Label>
        {control({
          id: `recruitment-${name}`,
          name,
          ...(typeof defaultValue === "string" ? { defaultValue } : {}),
          "aria-invalid": Boolean(fieldErrors[name]),
          "aria-describedby": fieldErrors[name] ? `recruitment-${name}-error` : undefined,
        })}
        {fieldErrors[name] && <p id={`recruitment-${name}-error`} className="text-sm text-destructive">{fieldErrors[name]}</p>}
      </div>
    );
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <Card><CardContent className="grid gap-5">
        <h2 className="text-base font-semibold">Public project information</h2>
        {field("title", "Title", (props) => <Input required {...props} />, true)}
        {field("slug", "URL slug", (props) => <Input placeholder="Generated from the title if blank" {...props} />)}
        {field("researchAreaId", "Research area", (props) => (
          <NativeSelect required {...props} defaultValue={values.researchAreaId}>
            {areas.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </NativeSelect>
        ), true)}
        {field("highlightTasks", "Project highlights and student tasks", (props) => <Textarea rows={5} placeholder="One public task or highlight per line." {...props} />)}
        {field("requiredSkills", "Required skills", (props) => <Textarea rows={3} {...props} />)}
      </CardContent></Card>

      <div className="grid content-start gap-5">
        <Card><CardContent className="grid gap-5">
          <h2 className="text-base font-semibold">Admin-only research notes</h2>
          <p className="text-xs leading-relaxed text-muted-foreground">These fields are never included in public page queries. Share them only with selected members.</p>
          {field("problemSummary", "Problem statement", (props) => <Textarea rows={4} {...props} />)}
          {field("novelty", "Novelty", (props) => <Textarea rows={4} {...props} />)}
          {field("methodology", "Method", (props) => <Textarea rows={4} {...props} />)}
          {field("datasetPlan", "Dataset plan", (props) => <Textarea rows={4} {...props} />)}
          {field("results", "Results / expected results", (props) => <Textarea rows={4} {...props} />)}
          {field("objectives", "Objectives (internal)", (props) => <Textarea rows={4} {...props} />)}
          {field("expectedContribution", "Expected contribution (internal)", (props) => <Textarea rows={4} {...props} />)}
        </CardContent></Card>
        <Card><CardContent className="grid gap-4">
          <h2 className="text-base font-semibold">Recruitment and deadlines</h2>
          {field("status", "Project status", (props) => (
            <NativeSelect defaultValue={values.status} {...props}>
              {Object.values(RecruitmentStatus).map((statusValue) => <option key={statusValue} value={statusValue}>{RECRUITMENT_STATUS_LABELS[statusValue]}</option>)}
            </NativeSelect>
          ))}
          {field("targetConferenceId", "Target conference", (props) => (
            <NativeSelect defaultValue={values.targetConferenceId} {...props}>
              <option value="">TBA / not selected</option>
              {conferences.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </NativeSelect>
          ))}
          {field("weeklyHours", "Weekly hours needed", (props) => <Input type="number" min={1} max={168} step={1} {...props} />)}
          {field("internalDeadlineAt", "Internal team deadline (Dhaka)", (props) => <Input type="datetime-local" {...props} />)}
          {field("recruitmentClosesAt", "Recruitment closes (Dhaka)", (props) => <Input type="datetime-local" {...props} />)}
          {field("displayOrder", "Display order", (props) => <Input type="number" min={0} step={1} {...props} />)}
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="published" defaultChecked={values.published} className="mt-1 size-4 accent-primary" />
            <span>Published on the public website</span>
          </label>
          <p className="text-xs leading-relaxed text-muted-foreground">To publish recruiting, complete every project detail, set both deadlines, add an open author position, and ensure the close date is before the abstract deadline.</p>
        </CardContent></Card>
        {error && <p role="alert" className="rounded-md bg-destructive/8 px-4 py-3 text-sm text-destructive">{error}</p>}
        <Button type="submit" pending={pending} className="w-full">{id ? "Save project" : "Create project"}</Button>
      </div>
    </form>
  );
}

interface PositionValues {
  id: string;
  recruitmentProjectId: string;
  number: number;
  displayName: string | null;
  displayRole: string | null;
  responsibility: string | null;
  listedConsent: boolean;
  status: AuthorshipPositionStatus;
  applicationCount: number;
}

function AuthorPositionForm({ projectId, position }: { projectId: string; position?: PositionValues }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError("");
    const data = new FormData(event.currentTarget);
    const status = enumValue(AuthorshipPositionStatus, String(data.get("status") ?? ""));
    if (status !== AuthorshipPositionStatus.OPEN && status !== AuthorshipPositionStatus.UNDER_REVIEW) {
      setError("Choose a valid position status.");
      setPending(false);
      return;
    }
    const text = (name: string) => {
      const value = data.get(name);
      return typeof value === "string" ? value : "";
    };
    const input = {
      recruitmentProjectId: projectId,
      number: Number(text("number")),
      displayName: text("displayName"),
      displayRole: text("displayRole"),
      responsibility: text("responsibility"),
      listedConsent: data.get("listedConsent") === "on",
      status,
    };
    let result: ActionResult<{ id: string }>;
    try {
      result = position
        ? await updateAuthorPosition({ id: position.id, values: input })
        : await createAuthorPosition(input);
    } catch {
      setError("The position could not be saved. Try again.");
      setPending(false);
      return;
    }
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.refresh();
  };

  const remove = async () => {
    if (!position || !window.confirm(`Delete position ${position.number}?`)) return;
    setPending(true);
    const result = await deleteAuthorPosition({ id: position.id }).catch(() => ({ ok: false as const, error: "The position could not be deleted." }));
    setPending(false);
    if (!result.ok) setError(result.error);
    else router.refresh();
  };

  const filled = position?.status === AuthorshipPositionStatus.FILLED;

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-xl border p-4 sm:grid-cols-2">
      <div className="grid gap-2">
        <Label htmlFor={`position-number-${position?.id ?? "new"}`}>Position number</Label>
        <Input id={`position-number-${position?.id ?? "new"}`} name="number" type="number" min={1} max={999} required defaultValue={position?.number ?? 1} disabled={filled} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`position-status-${position?.id ?? "new"}`}>Status</Label>
        <NativeSelect id={`position-status-${position?.id ?? "new"}`} name="status" defaultValue={position?.status === "UNDER_REVIEW" ? "UNDER_REVIEW" : "OPEN"} disabled={filled}>
          <option value="OPEN">Open</option>
          <option value="UNDER_REVIEW">Under review</option>
        </NativeSelect>
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`position-name-${position?.id ?? "new"}`}>Name (only list with consent)</Label>
        <Input id={`position-name-${position?.id ?? "new"}`} name="displayName" defaultValue={position?.displayName ?? ""} disabled={filled} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`position-role-${position?.id ?? "new"}`}>Role (only list with consent)</Label>
        <Input id={`position-role-${position?.id ?? "new"}`} name="displayRole" defaultValue={position?.displayRole ?? ""} disabled={filled} />
      </div>
      <div className="grid gap-2 sm:col-span-2">
        <Label htmlFor={`position-task-${position?.id ?? "new"}`}>Responsibility / tasks for this author</Label>
        <Textarea id={`position-task-${position?.id ?? "new"}`} name="responsibility" rows={2} defaultValue={position?.responsibility ?? ""} disabled={filled} />
      </div>
      <label className="flex items-start gap-3 text-sm sm:col-span-2">
        <input type="checkbox" name="listedConsent" defaultChecked={position?.listedConsent ?? false} className="mt-1 size-4 accent-primary" disabled={filled} />
        <span>This person explicitly agreed to have their name and role listed publicly.</span>
      </label>
      {error && <p role="alert" className="text-sm text-destructive sm:col-span-2">{error}</p>}
      {filled ? (
        <p className="text-sm text-muted-foreground sm:col-span-2">Filled positions are managed through the accepted application.</p>
      ) : (
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Button type="submit" pending={pending}>{position ? "Save position" : "Add position"}</Button>
          {position && <Button type="button" variant="outline" pending={pending} onClick={remove}>Delete position</Button>}
        </div>
      )}
      {position && <p className="text-xs text-muted-foreground sm:col-span-2">{position.applicationCount} application{position.applicationCount === 1 ? "" : "s"} linked</p>}
    </form>
  );
}

export function AuthorPositionsEditor({ projectId, positions }: { projectId: string; positions: PositionValues[] }) {
  return (
    <div className="grid gap-5">
      {positions.map((position) => <AuthorPositionForm key={position.id} projectId={projectId} position={position} />)}
      <AuthorPositionForm projectId={projectId} position={undefined} />
    </div>
  );
}

export function CloseRecruitmentButton({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const close = async () => {
    setPending(true);
    setError("");
    const result = await closeRecruitmentProject({ id: projectId }).catch(() => ({ ok: false as const, error: "Recruitment could not be closed." }));
    setPending(false);
    if (!result.ok) setError(result.error);
    else router.refresh();
  };
  return (
    <div className="grid gap-2">
      <Button type="button" variant="outline" pending={pending} onClick={close}>Close recruitment</Button>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
