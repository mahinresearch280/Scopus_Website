"use client";

import { Search, Users, X } from "lucide-react";
import { useState } from "react";
import { MemberCard } from "@/components/public/cards";
import { EmptyState, SectionHeading } from "@/components/public/page-parts";
import { Input } from "@/components/ui/input";
import { TeamCategory } from "@/generated/prisma/enums";
import { TEAM_CATEGORY_LABELS } from "@/lib/team";

type DirectoryMember = {
  id: string;
  slug: string;
  name: string;
  designation: string;
  category: TeamCategory;
  biography: string | null;
  researchInterests: string | null;
  affiliation: string | null;
  photoId: string | null;
};

const categories = [TeamCategory.FOUNDING_MEMBER, TeamCategory.CORE_TEAM, TeamCategory.RESEARCH_SCHOLAR];
const filters = [{ value: "ALL" as const, label: "All members" }, ...categories.map((value) => ({ value, label: TEAM_CATEGORY_LABELS[value] }))];

export function TeamDirectory({ members }: { members: DirectoryMember[] }) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<TeamCategory | "ALL">("ALL");
  const term = query.trim().toLowerCase();
  const matching = members.filter((member) => {
    if (activeCategory !== "ALL" && member.category !== activeCategory) return false;
    return !term || [member.name, member.designation, member.biography, member.researchInterests, member.affiliation]
      .some((value) => value?.toLowerCase().includes(term));
  });
  const groups = categories.flatMap((category) => {
    const group = matching.filter((member) => member.category === category);
    return group.length ? [{ category, members: group }] : [];
  });

  return (
    <div>
      <div className="mb-12 rounded-2xl border bg-card p-4 shadow-card sm:p-6">
        <div className="grid gap-5 lg:grid-cols-[minmax(16rem,1fr)_auto] lg:items-end">
          <div className="grid gap-2">
            <label htmlFor="team-search" className="text-sm font-semibold">Find a researcher</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input id="team-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, expertise, or affiliation" className="pl-10 pr-10" />
              {query && (
                <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground">
                  <X className="size-4" aria-hidden />
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter team by group">
            {filters.map((filter) => {
              const active = activeCategory === filter.value;
              return (
                <button key={filter.value} type="button" aria-pressed={active} onClick={() => setActiveCategory(filter.value)}
                  className={`rounded-full border px-3 py-2 text-sm font-medium transition-colors ${active ? "border-royal bg-accent text-royal-deep" : "bg-card text-muted-foreground hover:border-royal/50 hover:text-foreground"}`}>
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>
        <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
          Showing <span className="font-semibold text-foreground">{matching.length}</span> of {members.length} profiles
        </p>
      </div>

      {groups.length ? (
        <div className="grid gap-14">
          {groups.map(({ category, members: group }) => (
            <section key={category} aria-label={TEAM_CATEGORY_LABELS[category]}>
              <SectionHeading title={TEAM_CATEGORY_LABELS[category]} />
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {group.map((member) => <MemberCard key={member.id} member={member} />)}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <EmptyState icon={Users} title="No profiles match your search">
          <button type="button" onClick={() => { setQuery(""); setActiveCategory("ALL"); }} className="mt-2 font-medium text-primary underline-offset-4 hover:underline">
            Clear search and filters
          </button>
        </EmptyState>
      )}
    </div>
  );
}
