import { FileText, Image as ImageIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { fileUrl } from "@/lib/utils";

interface ProjectMaterialItem {
  id: string;
  title: string;
  description: string | null;
  fileId: string;
  file: { kind: string };
}

export function ProjectMaterials({ materials }: { materials: ProjectMaterialItem[] }) {
  if (!materials.length) return null;
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {materials.map((material) => {
        const href = fileUrl(material.fileId);
        if (!href) return null;
        const isImage = material.file.kind === "IMAGE";
        return (
          <li key={material.id} className="overflow-hidden rounded-xl border bg-card shadow-card">
            {isImage && (
              <Link href={href} target="_blank" rel="noreferrer" aria-label={`View ${material.title}`} className="relative block aspect-[4/3] bg-muted">
                <Image src={href} alt={material.title} fill sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw" className="object-cover" />
              </Link>
            )}
            <div className="flex items-start gap-3 p-4">
              {isImage ? <ImageIcon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden /> : <FileText className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />}
              <div className="min-w-0">
                <Link href={isImage ? href : `${href}?view`} target="_blank" rel="noreferrer" className="font-medium text-primary underline-offset-4 hover:underline">{material.title}</Link>
                {material.description && <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{material.description}</p>}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
