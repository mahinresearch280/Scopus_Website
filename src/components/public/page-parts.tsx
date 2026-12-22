import { ChevronRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface Crumb { label: string; href?: string }

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((c, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="size-3.5 text-muted-brand" aria-hidden />}
            {c.href ? <Link href={c.href} className="hover:text-foreground hover:underline">{c.label}</Link> : <span aria-current="page" className="line-clamp-1 text-foreground">{c.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHeader({ title, intro, crumbs, children }: { title: string; intro?: string; crumbs?: Crumb[]; children?: ReactNode }) {
  return (
    <div className="page-header-atmosphere relative isolate overflow-hidden border-b">
      <div className="absolute inset-0" aria-hidden />
      <div className="page-header-enter shell relative py-11 sm:py-14">
        {crumbs && <div className="mb-5"><Breadcrumbs items={crumbs} /></div>}
        <p className="mb-4 text-xs font-semibold tracking-[0.16em] text-primary">SCOPUS | AI RESEARCH</p>
        <h1 className="max-w-4xl text-3xl font-semibold leading-tight sm:text-[2.75rem]">{title}</h1>
        {intro && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">{intro}</p>}
        {children}
      </div>
    </div>
  );
}

export function SectionHeading({ title, href, linkLabel }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
      <h2 className="text-2xl font-semibold sm:text-3xl">{title}</h2>
      {href && <Link href={href} className="text-sm font-medium text-primary underline-offset-4 hover:underline">{linkLabel}</Link>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, className }: { icon: LucideIcon; title: string; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center rounded-xl border border-dashed border-input px-6 py-14 text-center", className)}>
      <span className="relative grid size-16 place-items-center rounded-full border text-primary">
        <span className="absolute inset-2 rounded-full border border-dashed" aria-hidden />
        <Icon className="size-6" aria-hidden />
      </span>
      <p className="mt-5 font-semibold">{title}</p>
      {children && <div className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">{children}</div>}
    </div>
  );
}

/** `html` must already have passed through sanitizeRichText, which every save action does. */
export function RichText({ html, className }: { html: string; className?: string }) {
  return <div className={cn("rich-text", className)} dangerouslySetInnerHTML={{ __html: html }} />;
}
