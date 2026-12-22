"use client";

import { useWatch } from "react-hook-form";
import { createAnnouncement, updateAnnouncement } from "@/actions/announcements";
import { createProject, updateProject } from "@/actions/projects";
import { createResearchArea, updateResearchArea } from "@/actions/research-areas";
import { createTeamMember, updateTeamMember } from "@/actions/team";
import { AREA_ICONS } from "@/components/public/area-icon";
import { ProjectStatus, TeamCategory } from "@/generated/prisma/enums";
import { PROJECT_STATUS_LABELS } from "@/lib/format";
import { TEAM_CATEGORY_LABELS } from "@/lib/team";
import { cn } from "@/lib/utils";
import {
  announcementSchema, projectSchema, researchAreaSchema, teamMemberSchema,
  type AnnouncementInput, type ProjectInput, type ResearchAreaInput, type TeamMemberInput,
} from "@/lib/validations/content";
import { EntityForm, FormSection, useZodForm } from "./form/entity-form";
import { PickField, RichTextField, SelectField, SwitchField, TextareaField, TextField, useField, type PickOption } from "./form/fields";
import { FileField } from "./form/file-field";
import { ProjectMaterialsField, ProjectVideosField, ResearchAreaVideosField, type MaterialFile, type VideoFiles } from "./form/research-media-fields";
import { SlugField } from "./form/slug-field";
import { useFormContext } from "react-hook-form";

interface FormProps<V> { id?: string; values: V; imageMb: number }

function IconField() {
  const { id } = useField("icon");
  const { setValue } = useFormContext<ResearchAreaInput>();
  const value = useWatch<ResearchAreaInput, "icon">({ name: "icon" });
  return (
    <div className="grid gap-2">
      <p id={id} className="text-sm font-medium">Icon</p>
      <div role="radiogroup" aria-labelledby={id} className="grid grid-cols-5 gap-1.5 sm:grid-cols-10 xl:grid-cols-5">
        {Object.entries(AREA_ICONS).map(([name, Icon]) => (
          <button key={name} type="button" role="radio" aria-checked={value === name} aria-label={name.replace(/-/g, " ")} title={name.replace(/-/g, " ")} onClick={() => setValue("icon", name, { shouldDirty: true })}
            className={cn("grid aspect-square place-items-center rounded-md border text-muted-foreground hover:border-muted-brand hover:text-foreground", value === name && "border-primary bg-accent text-primary hover:border-primary hover:text-primary")}>
            <Icon className="size-5" strokeWidth={1.6} />
          </button>
        ))}
      </div>
    </div>
  );
}

const orderHelp = "Lower numbers come first.";

export function ResearchAreaForm({ id, values, imageMb, videoMb, videoFiles = [] }: FormProps<ResearchAreaInput> & { videoMb: number; videoFiles?: VideoFiles[] }) {
  const form = useZodForm<ResearchAreaInput>(researchAreaSchema, values);
  return (
    <EntityForm form={form} isNew={!id} noun="Research area" backHref="/admin/research-areas" save={(v) => (id ? updateResearchArea({ id, values: v }) : createResearchArea(v))}
      side={<>
        <FormSection title="Publishing"><SwitchField name="published" label="Published" help="Drafts are hidden from the website." /><TextField name="displayOrder" label="Display order" type="number" min={0} help={orderHelp} /></FormSection>
        <FormSection title="Appearance"><IconField /><FileField name="coverId" label="Cover image" kind="IMAGE" maxMb={imageMb} /></FormSection>
      </>}>
      <FormSection title="Details">
        <TextField name="name" label="Name" required />
        <SlugField from="name" prefix="/research" isNew={!id} />
        <TextareaField name="summary" label="Summary" required help="One or two sentences, shown on cards." />
        <RichTextField name="description" label="Description" help="Shown on the area's own page." />
      </FormSection>
      <FormSection title="Research videos" description="Add demonstrations, talks, or explanations for this research area.">
        <ResearchAreaVideosField imageMb={imageMb} videoMb={videoMb} files={videoFiles} />
      </FormSection>
    </EntityForm>
  );
}

export function ProjectForm({ id, values, imageMb, pdfMb, videoMb, areas, members, publications, videoFiles = [], materialFiles = [] }: FormProps<ProjectInput> & { pdfMb: number; videoMb: number; areas: { value: string; label: string }[]; members: PickOption[]; publications: PickOption[]; videoFiles?: VideoFiles[]; materialFiles?: MaterialFile[] }) {
  const form = useZodForm<ProjectInput>(projectSchema, values);
  return (
    <EntityForm form={form} isNew={!id} noun="Project" backHref="/admin/projects" save={(v) => (id ? updateProject({ id, values: v }) : createProject(v))}
      side={<>
        <FormSection title="Publishing"><SwitchField name="published" label="Published" help="Drafts are hidden from the website." /></FormSection>
        <FormSection title="Status and dates">
          <SelectField name="status" label="Project status" options={Object.values(ProjectStatus).map((v) => ({ value: v, label: PROJECT_STATUS_LABELS[v] }))} />
          <TextField name="startDate" label="Start date" type="date" /><TextField name="endDate" label="End date" type="date" />
        </FormSection>
        <FormSection title="Cover image"><FileField name="coverId" label="Image" kind="IMAGE" maxMb={imageMb} /></FormSection>
      </>}>
      <FormSection title="Details">
        <TextField name="title" label="Title" required />
        <SlugField from="title" prefix="/projects" isNew={!id} />
        <TextareaField name="summary" label="Summary" required help="One or two sentences, shown on cards." />
        <RichTextField name="description" label="Description" />
        <TextareaField name="objectives" label="Objectives" rows={5} help="One objective per line." />
      </FormSection>
      <FormSection title="Connections">
        <SelectField name="researchAreaId" label="Research area" options={[{ value: "", label: "None" }, ...areas]} />
        <PickField name="memberIds" label="Team members" options={members} empty="Add team members first." />
        <PickField name="publicationIds" label="Related publications" options={publications} empty="There are no publications to link yet." />
      </FormSection>
      <FormSection title="Research videos" description="Add demonstrations, presentations, experimental results, or project explanations.">
        <ProjectVideosField imageMb={imageMb} videoMb={videoMb} files={videoFiles} />
      </FormSection>
      <FormSection title="Supporting materials" description="Upload project posters, PDFs, or additional images.">
        <ProjectMaterialsField imageMb={imageMb} pdfMb={pdfMb} files={materialFiles} />
      </FormSection>
    </EntityForm>
  );
}

export function TeamMemberForm({ id, values, imageMb }: FormProps<TeamMemberInput>) {
  const form = useZodForm<TeamMemberInput>(teamMemberSchema, values);
  return (
    <EntityForm form={form} isNew={!id} noun="Team member" backHref="/admin/team" save={(v) => (id ? updateTeamMember({ id, values: v }) : createTeamMember(v))}
      side={<>
        <FormSection title="Photo"><FileField name="photoId" label="Profile image" kind="IMAGE" maxMb={imageMb} help={`Upload a clear, front-facing photo; square JPG, PNG or WebP works best (up to ${imageMb} MB). The public profile automatically crops toward the face. Upload the image, then save the profile.`} /></FormSection>
        <FormSection title="Team section"><SelectField name="category" label="Category" options={Object.values(TeamCategory).map((value) => ({ value, label: TEAM_CATEGORY_LABELS[value] }))} /></FormSection>
        <FormSection title="Position in lists"><TextField name="displayOrder" label="Display order" type="number" min={0} help={orderHelp} /></FormSection>
      </>}>
      <FormSection title="Profile" description="Empty fields are left off the website.">
        <div className="grid gap-5 sm:grid-cols-2"><TextField name="name" label="Full name" required /><TextField name="designation" label="Designation" required /></div>
        <SlugField from="name" prefix="/team" isNew={!id} />
        <TextField name="affiliation" label="Institutional affiliation" />
        <TextareaField name="biography" label="Biography" rows={7} />
      </FormSection>
      <FormSection title="Interests and education" description="One item per line.">
        <TextareaField name="researchInterests" label="Research interests" /><TextareaField name="academicInterests" label="Academic interests" /><TextareaField name="qualifications" label="Educational qualifications" />
      </FormSection>
      <FormSection title="Contact and links">
        <TextField name="email" label="Email address" type="email" help="Shown publicly on the profile." />
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField name="linkedinUrl" label="LinkedIn URL" type="url" placeholder="https://" /><TextField name="scholarUrl" label="Google Scholar URL" type="url" placeholder="https://" />
          <TextField name="orcidUrl" label="ORCID URL" type="url" placeholder="https://" /><TextField name="websiteUrl" label="Personal website" type="url" placeholder="https://" />
        </div>
        <TextareaField name="profileLinks" label="Additional profile links" rows={6} help="One per line: Label | https://example.com. ResearchGate, GitHub, and other links can go here." />
      </FormSection>
    </EntityForm>
  );
}

export function AnnouncementForm({ id, values, imageMb, categories }: FormProps<AnnouncementInput> & { categories: string[] }) {
  const form = useZodForm<AnnouncementInput>(announcementSchema, values);
  return (
    <EntityForm form={form} isNew={!id} noun="Announcement" backHref="/admin/announcements" save={(v) => (id ? updateAnnouncement({ id, values: v }) : createAnnouncement(v))}
      side={<>
        <FormSection title="Publishing">
          <SwitchField name="published" label="Published" help="Drafts are hidden from the website." />
          <SwitchField name="featured" label="Featured" help="Shown first on the announcements page." />
          <TextField name="publishedAt" label="Publication date" type="date" help="Set to today when first published, if left empty." />
        </FormSection>
        <FormSection title="Details">
          <TextField name="category" label="Category" required list="announcement-categories" help="Pick one already in use or type a new one." />
          <datalist id="announcement-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
          <TextField name="authorName" label="Author" required />
        </FormSection>
        <FormSection title="Cover image"><FileField name="coverId" label="Image" kind="IMAGE" maxMb={imageMb} /></FormSection>
      </>}>
      <FormSection title="Announcement">
        <TextField name="title" label="Title" required />
        <SlugField from="title" prefix="/announcements" isNew={!id} />
        <TextareaField name="excerpt" label="Short summary" rows={3} help="Shown in lists. The start of the content is used when this is empty." />
        <RichTextField name="content" label="Content" />
      </FormSection>
    </EntityForm>
  );
}
