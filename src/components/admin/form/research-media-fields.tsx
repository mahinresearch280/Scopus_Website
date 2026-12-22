"use client";

import { Plus, Trash2 } from "lucide-react";
import { useFieldArray, useWatch } from "react-hook-form";
import type { ProjectInput, ResearchAreaInput, ResearchVideoInput } from "@/lib/validations/content";
import { Button } from "@/components/ui/button";
import { FileField, type FileInfo } from "./file-field";
import { SelectField, SwitchField, TextareaField, TextField } from "./fields";

export type VideoFiles = { videoFile: FileInfo | null; thumbnail: FileInfo | null };
export type MaterialFile = { file: FileInfo | null; kind: "IMAGE" | "PDF" };

function VideoRows({
  fields,
  add,
  remove,
  files,
  imageMb,
  videoMb,
}: {
  fields: { id: string }[];
  add: () => void;
  remove: (index: number) => void;
  files: VideoFiles[];
  imageMb: number;
  videoMb: number;
}) {
  return (
    <div className="grid gap-4">
      {fields.map((field, index) => (
        <fieldset key={field.id} className="grid gap-4 rounded-lg border p-4">
          <div className="flex items-center justify-between gap-3">
            <legend className="font-medium">Video {index + 1}</legend>
            <Button type="button" variant="ghost" size="sm" onClick={() => remove(index)} className="text-destructive"><Trash2 />Remove</Button>
          </div>
          <TextField name={`researchVideos.${index}.title`} label="Title" required />
          <FileField name={`researchVideos.${index}.videoFileId`} label="Video file" kind="VIDEO" maxMb={videoMb} initial={files[index]?.videoFile} help={`MP4 or WebM, up to ${videoMb} MB. Or provide a YouTube/Vimeo URL below.`} />
          <TextField name={`researchVideos.${index}.externalUrl`} label="YouTube or Vimeo URL" type="url" placeholder="https://" help="Use either a video file or a public YouTube/Vimeo URL, not both." />
          <FileField name={`researchVideos.${index}.thumbnailId`} label="Thumbnail image (optional)" kind="IMAGE" maxMb={imageMb} initial={files[index]?.thumbnail} />
          <TextareaField name={`researchVideos.${index}.description`} label="Description" rows={3} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField name={`researchVideos.${index}.displayOrder`} label="Display order" type="number" min={0} />
            <SwitchField name={`researchVideos.${index}.published`} label="Publish this video" help="The video appears only when its research area or project is public." />
          </div>
        </fieldset>
      ))}
      <Button type="button" variant="outline" onClick={add} className="justify-self-start"><Plus />Add video</Button>
    </div>
  );
}

export function ResearchAreaVideosField({ imageMb, videoMb, files }: { imageMb: number; videoMb: number; files: VideoFiles[] }) {
  const { fields, append, remove } = useFieldArray<ResearchAreaInput, "researchVideos">({ name: "researchVideos" });
  return <VideoRows fields={fields} files={files} imageMb={imageMb} videoMb={videoMb} remove={remove} add={() => append({
    title: "", description: "", externalUrl: "", videoFileId: "", thumbnailId: "", displayOrder: fields.length, published: false,
  } satisfies ResearchVideoInput)} />;
}

export function ProjectVideosField({ imageMb, videoMb, files }: { imageMb: number; videoMb: number; files: VideoFiles[] }) {
  const { fields, append, remove } = useFieldArray<ProjectInput, "researchVideos">({ name: "researchVideos" });
  return <VideoRows fields={fields} files={files} imageMb={imageMb} videoMb={videoMb} remove={remove} add={() => append({
    title: "", description: "", externalUrl: "", videoFileId: "", thumbnailId: "", displayOrder: fields.length, published: false,
  } satisfies ResearchVideoInput)} />;
}

function MaterialRows({
  fields,
  add,
  remove,
  files,
  imageMb,
  pdfMb,
}: {
  fields: { id: string }[];
  add: () => void;
  remove: (index: number) => void;
  files: MaterialFile[];
  imageMb: number;
  pdfMb: number;
}) {
  return (
    <div className="grid gap-4">
      {fields.map((field, index) => (
        <fieldset key={field.id} className="grid gap-4 rounded-lg border p-4">
          <div className="flex items-center justify-between gap-3">
            <legend className="font-medium">Material {index + 1}</legend>
            <Button type="button" variant="ghost" size="sm" onClick={() => remove(index)} className="text-destructive"><Trash2 />Remove</Button>
          </div>
          <TextField name={`materials.${index}.title`} label="Title" required />
          <SelectField name={`materials.${index}.mediaKind`} label="File type" options={[{ value: "PDF", label: "PDF" }, { value: "IMAGE", label: "Image / poster" }]} />
          <MaterialFileField index={index} files={files} imageMb={imageMb} pdfMb={pdfMb} />
          <TextareaField name={`materials.${index}.description`} label="Description" rows={2} />
          <TextField name={`materials.${index}.displayOrder`} label="Display order" type="number" min={0} />
        </fieldset>
      ))}
      <Button type="button" variant="outline" onClick={add} className="justify-self-start"><Plus />Add supporting material</Button>
    </div>
  );
}

function MaterialFileField({ index, files, imageMb, pdfMb }: { index: number; files: MaterialFile[]; imageMb: number; pdfMb: number }) {
  const kind = useWatch<ProjectInput, `materials.${number}.mediaKind`>({ name: `materials.${index}.mediaKind` }) ?? files[index]?.kind ?? "PDF";
  return <FileField name={`materials.${index}.fileId`} label={kind === "PDF" ? "PDF file" : "Image / poster"} kind={kind} maxMb={kind === "PDF" ? pdfMb : imageMb} initial={files[index]?.file} />;
}

export function ProjectMaterialsField({ imageMb, pdfMb, files }: { imageMb: number; pdfMb: number; files: MaterialFile[] }) {
  const { fields, append, remove } = useFieldArray<ProjectInput, "materials">({ name: "materials" });
  return <MaterialRows fields={fields} files={files} imageMb={imageMb} pdfMb={pdfMb} remove={remove} add={() => append({
    title: "", description: "", mediaKind: "PDF", fileId: "", displayOrder: fields.length,
  })} />;
}
