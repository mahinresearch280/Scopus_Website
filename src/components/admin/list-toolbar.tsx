"use client";

import { Loader2, Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useRef, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input, NativeSelect } from "@/components/ui/input";

interface Filter { name: string; label: string; options: { value: string; label: string }[] }

/** Search box and filters above an admin table. State lives in the address; changing anything returns to page 1. */
export function ListToolbar({ placeholder, filters = [] }: { placeholder: string; filters?: Filter[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function set(name: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    next.delete("page");
    startTransition(() => router.replace(next.size ? `${pathname}?${next}` : pathname, { scroll: false }));
  }
  const active = ["q", ...filters.map((f) => f.name)].some((n) => params.get(n));

  return (
    <form role="search" className="flex flex-wrap items-center gap-2 border-b p-3" onSubmit={(e) => { e.preventDefault(); clearTimeout(timer.current); set("q", String(new FormData(e.currentTarget).get("q") ?? "").trim()); }}>
      <div className="relative min-w-56 flex-1">
        {pending ? <Loader2 className="absolute left-3 top-3 size-4 animate-spin text-muted-brand" aria-hidden /> : <Search className="absolute left-3 top-3 size-4 text-muted-brand" aria-hidden />}
        <Input
          key={params.get("q") ? "filled" : "empty"} name="q" type="search" defaultValue={params.get("q") ?? ""} placeholder={placeholder} aria-label={placeholder} className="pl-9"
          autoFocus={Boolean(params.get("q"))}
          onChange={(e) => { const v = e.target.value.trim(); clearTimeout(timer.current); timer.current = setTimeout(() => set("q", v), 350); }}
        />
      </div>
      {filters.map((f) => (
        <NativeSelect key={f.name} value={params.get(f.name) ?? ""} onChange={(e) => set(f.name, e.target.value)} aria-label={f.label} className="w-auto max-w-52">
          <option value="">{f.label}</option>{f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </NativeSelect>
      ))}
      {active && <Button variant="ghost" onClick={() => startTransition(() => router.replace(pathname, { scroll: false }))}>Clear</Button>}
    </form>
  );
}
