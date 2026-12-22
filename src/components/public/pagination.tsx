import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PaginationProps { page: number; pages: number; hrefFor: (page: number) => string }

/** First, last and the neighbours of the current page, with null marking a gap. */
function pageList(page: number, pages: number): (number | null)[] {
  const wanted = [...new Set([1, page - 1, page, page + 1, pages])].filter((p) => p >= 1 && p <= pages).sort((a, b) => a - b);
  return wanted.flatMap((p, i) => (i > 0 && p - wanted[i - 1] > 1 ? [null, p] : [p]));
}

export function Pagination({ page, pages, hrefFor }: PaginationProps) {
  if (pages <= 1) return null;
  const step = (target: number, label: string, Icon: typeof ChevronLeft) =>
    target < 1 || target > pages ? null : (
      <Link href={hrefFor(target)} aria-label={label} className={buttonVariants({ variant: "outline", size: "icon" })}><Icon /></Link>
    );
  return (
    <nav aria-label="Pages" className="flex items-center justify-center gap-1.5">
      {step(page - 1, "Previous page", ChevronLeft)}
      {pageList(page, pages).map((p, i) =>
        p === null ? <span key={`gap-${i}`} className="px-1 text-muted-foreground" aria-hidden>…</span> : (
          <Link key={p} href={hrefFor(p)} aria-label={`Page ${p}`} aria-current={p === page ? "page" : undefined} className={cn(buttonVariants({ variant: p === page ? "default" : "ghost", size: "icon" }))}>{p}</Link>
        ))}
      {step(page + 1, "Next page", ChevronRight)}
    </nav>
  );
}
