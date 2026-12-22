import { Search } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { PageTitle } from "@/components/admin/page-title";
import { EmptyState } from "@/components/public/page-parts";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { requireAdmin } from "@/lib/auth/guard";
import { searchEverything } from "@/lib/queries/admin";
import { param } from "@/lib/queries/public";

export const metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: PageProps<"/admin/search">) {
  await requireAdmin("content:manage");
  const q = param(await searchParams, "q").slice(0, 200);
  const groups = q ? await searchEverything(q) : [];
  return (
    <>
      <PageTitle title={q ? `Results for “${q}”` : "Search"} />
      <Form action="/admin/search" role="search" className="mb-6 flex max-w-xl gap-2"><Input key={q} name="q" type="search" defaultValue={q} aria-label="Search all content" placeholder="Search all content" autoFocus={!q} /><Button type="submit"><Search />Search</Button></Form>
      {groups.length ? (
        <div className="grid max-w-4xl gap-6">{groups.map((g) => (
          <Card key={g.label} className="overflow-hidden"><CardHeader className="pb-3"><CardTitle>{g.label}</CardTitle></CardHeader><ul className="divide-y border-t">{g.rows.map((r) => <li key={r.id}><Link href={r.href} className="block px-5 py-3 text-sm hover:bg-accent/60">{r.label}</Link></li>)}</ul></Card>
        ))}</div>
      ) : <EmptyState icon={Search} title={q ? "Nothing matches" : "Search publications, projects, people and messages"}>{q ? "Check the spelling or try fewer words." : "Enter a word or name above."}</EmptyState>}
    </>
  );
}
