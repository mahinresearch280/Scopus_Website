"use client";

import { Eye } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormProvider, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { createPublication, updatePublication } from "@/actions/publications";
import { PublicationView, type PublicationViewData } from "@/components/publications/publication-view";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PublicationStatus, PublicationType } from "@/generated/prisma/enums";
import { PUBLICATION_STATUS_LABELS, PUBLICATION_TYPE_LABELS } from "@/lib/format";
import { publicationSchema, type PublicationInput } from "@/lib/validations/publication";
import { FormBar, FormSection, submitWith, useZodForm } from "../form/entity-form";
import { PickField, RichTextField, SelectField, SwitchField, TextareaField, TextField } from "../form/fields";
import { FileField, type FileInfo } from "../form/file-field";
import { SlugField } from "../form/slug-field";
import { AuthorFields, type PersonOption } from "./author-fields";
import { KeywordField } from "./keyword-field";

export interface PublicationFormProps {
  id?: string;
  savedStatus?: PublicationStatus;
  values: PublicationInput;
  files: { pdf: FileInfo | null; cover: FileInfo | null };
  areas: { id: string; name: string; slug: string; published: boolean }[];
  members: PersonOption[];
  coauthors: PersonOption[];
  limits: { pdf: number; image: number };
}

const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

function toPreview(v: PublicationInput, areas: PublicationFormProps["areas"], pdf: FileInfo | null): PublicationViewData {
  const date = text(v.publicationDate);
  return {
    slug: v.slug || "preview", title: v.title, type: v.type, abstract: v.abstract, description: text(v.description), methodology: text(v.methodology),
    findings: text(v.findings), references: text(v.references), journalName: text(v.journalName), conferenceName: text(v.conferenceName), publisher: text(v.publisher),
    publicationYear: Number(v.publicationYear) || new Date().getFullYear(), publicationDate: date ? new Date(`${date}T00:00:00Z`) : null, volume: text(v.volume), issue: text(v.issue),
    pages: text(v.pages), doi: text(v.doi)?.replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)/i, "") ?? null, isbn: text(v.isbn), externalUrl: text(v.externalUrl), codeUrl: text(v.codeUrl), datasetUrl: text(v.datasetUrl),
    authors: v.authors.filter((a) => a.name.trim()).map((a, i) => ({ affiliation: text(a.affiliation), author: { id: String(i), name: a.name.trim(), teamMember: null } })),
    areas: areas.filter((a) => v.areaIds.includes(a.id)), keywords: v.keywords.map((name) => ({ name })), projects: [], pdf: pdf && { id: pdf.id, size: pdf.size },
  };
}

export function PublicationForm({ id, savedStatus, values, files, areas, members, coauthors, limits }: PublicationFormProps) {
  const router = useRouter();
  const form = useZodForm<PublicationInput>(publicationSchema, values);
  const [pdf, setPdf] = useState(files.pdf);
  const [preview, setPreview] = useState<PublicationViewData | null>(null);
  const [submitting, setSubmitting] = useState<"main" | "publish" | null>(null);
  const status = useWatch({ control: form.control, name: "status" });

  async function save(button: "main" | "publish") {
    const previous = form.getValues("status");
    if (button === "publish") form.setValue("status", "PUBLISHED");
    setSubmitting(button);
    let saved = false;
    await submitWith(form, (v) => (id ? updatePublication({ id, values: v }) : createPublication(v)), (data) => {
      saved = true;
      const message = data.status === "PUBLISHED" ? (savedStatus === "PUBLISHED" ? "Changes are live" : "Paper published") : data.status === "ARCHIVED" ? "Paper archived" : "Draft saved";
      toast.success(message, data.status === "PUBLISHED" ? { action: { label: "View page", onClick: () => window.open(`/publications/${data.slug}`, "_blank", "noopener") } } : undefined);
      router.push("/admin/publications");
      router.refresh();
    });
    if (!saved && button === "publish") form.setValue("status", previous);
    setSubmitting(null);
  }

  const mainLabel = status === "DRAFT" ? "Save draft" : status === "ARCHIVED" ? "Save and archive" : savedStatus === "PUBLISHED" ? "Save changes" : "Publish";

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={(e) => { e.preventDefault(); void save("main"); }}>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="grid min-w-0 content-start gap-6">
            <FormSection title="Basic information">
              <TextField name="title" label="Paper title" required />
              <SlugField from="title" prefix="/publications" isNew={!id} />
              <TextareaField name="abstract" label="Abstract" rows={8} help="Plain text. Required before the paper can be published." />
              <RichTextField name="description" label="Full description" help="Optional. Context for a wider audience, shown below the abstract." />
            </FormSection>

            <FormSection title="Authors" description="In the order they appear on the paper. For a compound family name, write “Family, Given” so citations come out right.">
              <AuthorFields members={members} coauthors={coauthors} />
            </FormSection>

            <FormSection title="Publication information">
              <div className="grid gap-5 sm:grid-cols-3">
                <SelectField name="type" label="Publication type" options={Object.values(PublicationType).map((v) => ({ value: v, label: PUBLICATION_TYPE_LABELS[v] }))} />
                <TextField name="publicationYear" label="Publication year" type="number" inputMode="numeric" required />
                <TextField name="publicationDate" label="Publication date" type="date" />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField name="journalName" label="Journal name" />
                <TextField name="conferenceName" label="Conference name" />
                <TextField name="publisher" label="Publisher" />
                <TextField name="isbn" label="ISBN" />
              </div>
              <div className="grid gap-5 sm:grid-cols-3">
                <TextField name="volume" label="Volume" />
                <TextField name="issue" label="Issue" />
                <TextField name="pages" label="Page range" placeholder="10-18" />
              </div>
            </FormSection>

            <FormSection title="Research details">
              <KeywordField />
              <RichTextField name="methodology" label="Methodology" />
              <RichTextField name="findings" label="Findings" />
              <TextareaField name="references" label="References" rows={8} help="One reference per line." />
            </FormSection>

            <FormSection title="Links">
              <TextField name="doi" label="DOI" placeholder="10.1234/example" help="Paste the DOI or its full doi.org address. The link is created for you." />
              <TextField name="externalUrl" label="External publication URL" type="url" placeholder="https://" />
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField name="codeUrl" label="Code repository URL" type="url" placeholder="https://" />
                <TextField name="datasetUrl" label="Dataset URL" type="url" placeholder="https://" />
              </div>
            </FormSection>

            <FormSection title="Search engines" description="Optional. The title and abstract are used when these are empty.">
              <TextField name="metaTitle" label="Meta title" />
              <TextareaField name="metaDescription" label="Meta description" rows={3} />
            </FormSection>
          </div>

          <div className="grid content-start gap-6">
            <FormSection title="Publishing">
              <SelectField name="status" label="Status" options={Object.values(PublicationStatus).map((v) => ({ value: v, label: PUBLICATION_STATUS_LABELS[v] }))}
                help={{ DRAFT: "Only administrators can see drafts.", PUBLISHED: "Visible to everyone on the website.", ARCHIVED: "Hidden from the website but kept here." }[status]} />
              <TextField name="publishedAt" label="Published on this site" type="date" help="Set to today when first published, if left empty." />
              <SwitchField name="featured" label="Featured" help="Shown first on the homepage." />
            </FormSection>
            <FormSection title="Files">
              <FileField name="pdfId" label="Paper PDF" kind="PDF" maxMb={limits.pdf} initial={files.pdf} onUploaded={setPdf} />
              <FileField name="coverId" label="Cover image" kind="IMAGE" maxMb={limits.image} initial={files.cover} />
            </FormSection>
            <FormSection title="Research categories">
              <PickField name="areaIds" label="Research areas" options={areas.map((a) => ({ id: a.id, label: a.name, detail: a.published ? undefined : "Not published" }))} empty="Add a research area first." />
            </FormSection>
          </div>
        </div>

        <FormBar>
          <Button variant="ghost" asChild><Link href="/admin/publications">Cancel</Link></Button>
          <Button variant="outline" onClick={() => setPreview(toPreview(form.getValues(), areas, pdf))}><Eye />Preview</Button>
          <Button type="submit" variant={status === "DRAFT" ? "outline" : "default"} pending={submitting === "main"} disabled={submitting !== null}>{mainLabel}</Button>
          {status === "DRAFT" && <Button pending={submitting === "publish"} disabled={submitting !== null} onClick={() => void save("publish")}>Publish</Button>}
        </FormBar>
      </form>

      <Dialog open={preview !== null} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="max-w-6xl bg-background sm:p-10">
          <DialogHeader><DialogTitle>Preview</DialogTitle><DialogDescription>How the page will look with what you have entered. Nothing has been saved.</DialogDescription></DialogHeader>
          {preview && <div className="min-w-0"><PublicationView publication={preview} /></div>}
        </DialogContent>
      </Dialog>
    </FormProvider>
  );
}
