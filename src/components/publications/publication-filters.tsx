"use client";

import { Loader2, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";

interface Props {
  values: { q: string; in: string; area: string; year: string; type: string; sort: string };
  areas: { slug: string; name: string }[];
  years: number[];
  types: { value: string; label: string }[];
}

const DEFAULTS: Record<string, string> = { in: "all", sort: "newest" };

/** Filters live in the address, so a filtered list can be bookmarked and shared. Works without JavaScript too. */
export function PublicationFilters({ values, areas, years, types }: Props) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const active = Boolean(values.q || values.area || values.year || values.type);

  function apply() {
    const query = new URLSearchParams();
    for (const [k, v] of new FormData(form.current!)) {
      const value = String(v).trim();
      if (value && DEFAULTS[k] !== value) query.set(k, value);
    }
    if (!query.has("q")) query.delete("in");
    startTransition(() => router.push(query.size ? `/publications?${query}` : "/publications", { scroll: false }));
  }

  return (
    <form
      ref={form} role="search" action="/publications" key={JSON.stringify(values)} className="grid gap-3 rounded-xl border bg-card p-4 shadow-card"
      onSubmit={(e) => { e.preventDefault(); apply(); }}
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-brand" aria-hidden />
          <Input name="q" type="search" defaultValue={values.q} placeholder="Search publications" aria-label="Search publications" className="pl-9" />
        </div>
        <NativeSelect name="in" defaultValue={values.in} aria-label="Search in" className="sm:w-40" onChange={() => form.current?.q.value && apply()}>
          <option value="all">All fields</option><option value="title">Title</option><option value="author">Author</option><option value="keyword">Keyword</option>
        </NativeSelect>
        <Button type="submit">{pending ? <Loader2 className="animate-spin" /> : <Search />}Search</Button>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <NativeSelect name="area" defaultValue={values.area} onChange={apply} aria-label="Research area">
          <option value="">All research areas</option>{areas.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
        </NativeSelect>
        <NativeSelect name="year" defaultValue={values.year} onChange={apply} aria-label="Year">
          <option value="">All years</option>{years.map((y) => <option key={y} value={y}>{y}</option>)}
        </NativeSelect>
        <NativeSelect name="type" defaultValue={values.type} onChange={apply} aria-label="Publication type">
          <option value="">All types</option>{types.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </NativeSelect>
        <NativeSelect name="sort" defaultValue={values.sort} onChange={apply} aria-label="Sort by">
          <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
        </NativeSelect>
      </div>
      {active && <Button variant="link" className="justify-self-start" onClick={() => startTransition(() => router.push("/publications", { scroll: false }))}><X />Clear filters</Button>}
    </form>
  );
}
