"use client";

import { Check, Copy, Download } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { citeAPA, citeBibTeX, citeMLA, type Citable } from "@/lib/citations";
import { cn } from "@/lib/utils";

const FORMATS = [
  { id: "apa", label: "APA", cite: citeAPA },
  { id: "mla", label: "MLA", cite: citeMLA },
  { id: "bibtex", label: "BibTeX", cite: citeBibTeX },
] as const;

export function CitationBox({ publication }: { publication: Citable }) {
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      toast.error("Your browser blocked copying. Select the text and copy it instead.");
    }
  }

  function download(text: string) {
    const url = URL.createObjectURL(new Blob([text], { type: "application/x-bibtex" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${publication.slug || "citation"}.bib` });
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Tabs defaultValue="apa" className="rounded-xl border bg-card">
      <TabsList className="px-3" aria-label="Citation format">
        {FORMATS.map((f) => <TabsTrigger key={f.id} value={f.id}>{f.label}</TabsTrigger>)}
      </TabsList>
      {FORMATS.map((f) => {
        const text = f.cite(publication);
        return (
          <TabsContent key={f.id} value={f.id} className="p-5">
            <p className={cn("break-words text-sm leading-relaxed", f.id === "bibtex" && "overflow-x-auto whitespace-pre font-mono text-[0.8125rem]")}>{text}</p>
            <div className="mt-4 flex gap-2">
              <Button variant="outline" size="sm" onClick={() => copy(f.id, text)}>{copied === f.id ? <><Check />Copied</> : <><Copy />Copy citation</>}</Button>
              {f.id === "bibtex" && <Button variant="outline" size="sm" onClick={() => download(text)}><Download />Download .bib</Button>}
            </div>
          </TabsContent>
        );
      })}
    </Tabs>
  );
}
