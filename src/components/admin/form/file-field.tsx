"use client";

import { FileText, ImagePlus, Loader2, Trash2, Upload, Video } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/format";
import { cn, fileUrl } from "@/lib/utils";
import { FieldFrame, useField } from "./fields";

export interface FileInfo { id: string; originalName: string; size: number }
interface Props { name: string; label: string; kind: "IMAGE" | "PDF" | "VIDEO"; maxMb: number; help?: string; initial?: FileInfo | null; onUploaded?: (file: FileInfo | null) => void }

const ACCEPT = { IMAGE: "image/jpeg,image/png,image/webp", PDF: "application/pdf,.pdf", VIDEO: "video/mp4,video/webm,.mp4,.webm" };

/** Uploads straight away and keeps only the file id in the form. Files never saved are removed after a day. */
export function FileField({ name, label, kind, maxMb, help, initial = null, onUploaded }: Props) {
  const { id, error } = useField(name);
  const { setValue, setError, clearErrors } = useFormContext();
  const value = useWatch({ name }) as string | null;
  const [info, setInfo] = useState<FileInfo | null>(initial);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  function apply(file: FileInfo | null) {
    setInfo(file);
    setValue(name, file?.id ?? "", { shouldDirty: true });
    onUploaded?.(file);
  }

  async function upload(file: File | undefined) {
    if (!file) return;
    clearErrors(name);
    if (file.size > maxMb * 1024 * 1024) return setError(name, { message: `This file is ${formatBytes(file.size)}. The limit is ${maxMb} MB.` });
    setBusy(true);
    try {
      const body = new FormData();
      body.set("kind", kind);
      body.set("file", file);
      const response = await fetch("/api/admin/uploads", { method: "POST", body });
      const result = await response.json().catch(() => ({ error: "The upload was rejected by the server." }));
      if (!response.ok) setError(name, { message: result.error });
      else apply(result);
    } catch {
      setError(name, { message: "The upload was interrupted. Check your connection and try again." });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  const src = fileUrl(value);
  const Icon = kind === "PDF" ? FileText : kind === "VIDEO" ? Video : ImagePlus;
  return (
    <FieldFrame id={id} label={label} error={error} help={help ?? (kind === "PDF" ? `PDF, up to ${maxMb} MB.` : kind === "VIDEO" ? `MP4 or WebM, up to ${maxMb} MB.` : `JPG, PNG or WebP, up to ${maxMb} MB.`)}>
      <input ref={input} id={id} type="file" accept={ACCEPT[kind]} className="peer sr-only" disabled={busy} aria-describedby={`${id}-note`} onChange={(e) => upload(e.target.files?.[0])} />
      {src ? (
        <div className="overflow-hidden rounded-md border bg-card">
          {kind === "IMAGE" && <div className="relative aspect-[16/9] bg-muted"><Image src={src} alt="Current image" fill sizes="24rem" className="object-contain" /></div>}
          {kind === "VIDEO" && <video src={src} controls preload="metadata" className="max-h-64 w-full bg-black" />}
          <div className={cn("flex flex-wrap items-center gap-2 p-2.5", kind === "IMAGE" && "border-t")}>
            {kind === "PDF" && <a href={`${src}?view`} target="_blank" className="flex min-w-0 flex-1 items-center gap-2 text-sm hover:text-primary"><FileText className="size-4 shrink-0 text-primary" /><span className="truncate">{info?.originalName ?? "Current PDF"}</span>{info && <span className="shrink-0 text-muted-foreground">{formatBytes(info.size)}</span>}</a>}
            <Button variant="outline" size="sm" pending={busy} onClick={() => input.current?.click()}>{!busy && <Upload />}Replace</Button>
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => apply(null)} className="text-destructive"><Trash2 />Remove</Button>
          </div>
        </div>
      ) : (
        <label
          htmlFor={id} onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); void upload(e.dataTransfer.files[0]); }}
          className={cn("grid cursor-pointer place-items-center gap-2 rounded-md border border-dashed border-input px-4 py-7 text-center text-sm text-muted-foreground transition-colors hover:border-primary hover:bg-accent/50 peer-focus-visible:border-primary peer-focus-visible:ring-3 peer-focus-visible:ring-ring/20", dragging && "border-primary bg-accent", error && "border-destructive")}
        >
          {busy ? <><Loader2 className="size-5 animate-spin text-primary" />Uploading…</> : <><Icon className="size-5 text-primary" /><span><span className="font-medium text-primary">Choose a file</span> or drop it here</span></>}
        </label>
      )}
    </FieldFrame>
  );
}
