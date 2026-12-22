import { ArrowDown, ArrowUp, ChevronsUpDown, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { EmptyState } from "@/components/public/page-parts";
import { Pagination } from "@/components/public/pagination";
import { TableHead } from "@/components/ui/table";

export type ListParams = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function readList<S extends string>(sp: ListParams, sorts: readonly S[], fallback: `${S}.${"asc" | "desc"}`) {
  const [rawKey, rawDir] = (one(sp.sort) || fallback).split(".");
  const [defKey, defDir] = fallback.split(".") as [S, "asc" | "desc"];
  const key = sorts.find((s) => s === rawKey) ?? defKey;
  const dir: "asc" | "desc" = rawDir === "asc" || rawDir === "desc" ? rawDir : defDir;
  const page = Math.min(Math.max(1, Math.trunc(Number(one(sp.page))) || 1), 100_000);
  const href = (patch: Record<string, string>) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...Object.fromEntries(Object.entries(sp).map(([k, v]) => [k, one(v)])), ...patch })) if (v) q.set(k, v);
    return `?${q}`;
  };
  return { q: one(sp.q).trim().slice(0, 200), key, dir, page, href, get: (name: string) => one(sp[name]) };
}
export type ListState = ReturnType<typeof readList>;
export const PER_PAGE = 15;

export function SortHead({ state, column, children }: { state: ListState; column: string; children: ReactNode }) {
  const active = state.key === column;
  const Icon = !active ? ChevronsUpDown : state.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <TableHead aria-sort={active ? (state.dir === "asc" ? "ascending" : "descending") : undefined}>
      <Link href={state.href({ sort: `${column}.${active && state.dir === "asc" ? "desc" : "asc"}`, page: "" })} scroll={false} className="-mx-1 inline-flex items-center gap-1 rounded-sm px-1 hover:text-foreground">
        {children}<Icon className="size-3.5" aria-hidden />
      </Link>
    </TableHead>
  );
}

export function ListFooter({ state, total }: { state: ListState; total: number }) {
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-sm text-muted-foreground">
      <p>{total} {total === 1 ? "item" : "items"}{pages > 1 && `, page ${state.page} of ${pages}`}</p>
      <Pagination page={state.page} pages={pages} hrefFor={(p) => state.href({ page: p > 1 ? String(p) : "" })} />
    </div>
  );
}

export function ListEmpty({ icon, filtered, title, children }: { icon: LucideIcon; filtered: boolean; title: string; children: ReactNode }) {
  return (
    <div className="p-4">
      {filtered ? <EmptyState icon={icon} title="Nothing matches">Try other words, or clear the search and filters.</EmptyState> : <EmptyState icon={icon} title={title}>{children}</EmptyState>}
    </div>
  );
}
