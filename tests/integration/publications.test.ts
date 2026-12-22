import { beforeEach, describe, expect, it } from "vitest";
import { createPublication, deletePublication, setPublicationStatus, updatePublication } from "@/actions/publications";
import { deleteTeamMember, updateTeamMember } from "@/actions/team";
import { prisma } from "@/lib/prisma";
import { getPublicPublication, getRelatedPublications, getResearchMap, getSiteStats, parsePublicationFilters, searchPublications } from "@/lib/queries/public";
import { ok, paper, signInAs } from "../helpers/fixtures";

const search = async (params: Record<string, string> = {}) => (await searchPublications(parsePublicationFilters(params))).items.map((p) => p.title);

beforeEach(async () => {
  await prisma.publication.deleteMany();
  await prisma.author.deleteMany();
  await prisma.teamMember.deleteMany();
  await prisma.researchArea.deleteMany();
  await signInAs("ADMIN");
});

describe("public visibility", () => {
  it("follows publish, edit, unpublish, archive and delete", async () => {
    const { id, slug } = ok(await createPublication(paper({ title: "Visible soon" })));
    expect(await getPublicPublication(slug)).toBeNull();
    expect(await search()).toEqual([]);

    ok(await setPublicationStatus({ id, status: "PUBLISHED" }));
    expect((await getPublicPublication(slug))?.title).toBe("Visible soon");
    expect((await getPublicPublication(slug))?.publishedAt).not.toBeNull();
    expect((await getSiteStats()).publications).toBe(1);

    ok(await updatePublication({ id, values: paper({ title: "Edited title", slug, status: "PUBLISHED" }) }));
    expect(await search()).toEqual(["Edited title"]);

    for (const status of ["DRAFT", "ARCHIVED"] as const) {
      ok(await setPublicationStatus({ id, status }));
      expect(await getPublicPublication(slug)).toBeNull();
      expect(await search()).toEqual([]);
    }
    ok(await deletePublication({ id }));
    expect(await prisma.publication.count()).toBe(0);
    expect(await prisma.author.count()).toBe(0);
  });

  it("never shows drafts or unpublished areas through related lists or the map", async () => {
    const [area, hidden] = await Promise.all([
      prisma.researchArea.create({ data: { name: "Open", slug: "open", summary: "s", published: true } }),
      prisma.researchArea.create({ data: { name: "Hidden", slug: "hidden", summary: "s", published: false } }),
    ]);
    const areaIds = [area.id, hidden.id];
    const { slug } = ok(await createPublication(paper({ title: "Public", areaIds, status: "PUBLISHED" })));
    ok(await createPublication(paper({ title: "Secret draft", areaIds })));
    ok(await createPublication(paper({ title: "Sibling", areaIds, status: "PUBLISHED" })));
    const p = (await getPublicPublication(slug))!;
    expect(p.areas.map((a) => a.name)).toEqual(["Open"]);
    expect((await getRelatedPublications(p)).map((r) => r.title)).toEqual(["Sibling"]);
    expect((await getResearchMap()).nodes).toEqual([{ slug: "open", name: "Open", papers: 2 }]);
    expect(await search({ area: "hidden" })).toEqual([]);
  });

  it("will not publish a paper without an abstract and author", async () => {
    const { id } = ok(await createPublication(paper({ abstract: "", authors: [] })));
    expect(await setPublicationStatus({ id, status: "PUBLISHED" })).toMatchObject({ ok: false });
  });
});

describe("saving", () => {
  it("keeps author order and links members and co-authors across papers", async () => {
    const member = await prisma.teamMember.create({ data: { name: "Lab Person", slug: "lab-person", designation: "Researcher" } });
    const first = ok(await createPublication(paper({ status: "PUBLISHED", authors: [{ name: "Outside Person", affiliation: "Elsewhere" }, { teamMemberId: member.id, name: "ignored" }] })));
    ok(await createPublication(paper({ authors: [{ name: "Outside Person" }] })));
    expect((await getPublicPublication(first.slug))?.authors.map((a) => a.author.name)).toEqual(["Outside Person", "Lab Person"]);
    expect(await prisma.author.count()).toBe(2);

    const { id: _id, createdAt: _c, updatedAt: _u, ...values } = member;
    void _id; void _c; void _u;
    ok(await updateTeamMember({ id: member.id, values: { ...values, name: "Lab Person Renamed" } }));
    expect(await search({ q: "renamed", in: "author" })).toHaveLength(1);
    ok(await deleteTeamMember({ id: member.id }));
    expect((await getPublicPublication(first.slug))?.authors.at(-1)?.author).toMatchObject({ name: "Lab Person Renamed", teamMember: null });
  });

  it("numbers generated slugs, and rejects a taken slug or DOI", async () => {
    const a = ok(await createPublication(paper({ doi: "10.1234/one" })));
    const b = ok(await createPublication(paper()));
    expect([a.slug, b.slug]).toEqual(["test-fixture-paper", "test-fixture-paper-2"]);
    expect(await createPublication(paper({ slug: a.slug }))).toMatchObject({ ok: false, fieldErrors: { slug: expect.any(String) } });
    expect(await createPublication(paper({ doi: "doi:10.1234/ONE" }))).toMatchObject({ ok: false, fieldErrors: { doi: expect.any(String) } });
  });

  it("changes nothing when part of a save fails", async () => {
    const { id } = ok(await createPublication(paper({ title: "Original" })));
    const result = await updatePublication({ id, values: paper({ title: "Changed", authors: [{ teamMemberId: "missing", name: "Nobody" }] }) });
    expect(result).toMatchObject({ ok: false, fieldErrors: { "authors.0.name": expect.any(String) } });
    expect((await prisma.publication.findUniqueOrThrow({ where: { id }, include: { authors: true } }))).toMatchObject({ title: "Original", authors: [{ position: 0 }] });
  });

  it("removes unsafe HTML before storing", async () => {
    const { id } = ok(await createPublication(paper({ findings: "<p>Fine</p><script>alert(1)</script>" })));
    expect((await prisma.publication.findUniqueOrThrow({ where: { id } })).findings).toBe("<p>Fine</p>");
  });
});

describe("search", () => {
  beforeEach(async () => {
    ok(await createPublication(paper({ title: "Reading images", keywords: ["vision"], publicationYear: 2022, status: "PUBLISHED", authors: [{ name: "Rosa Alpha" }] })));
    ok(await createPublication(paper({ title: "Reading text", keywords: ["language"], publicationYear: 2024, type: "CONFERENCE_PAPER", status: "PUBLISHED", authors: [{ name: "Sam Beta" }] })));
  });
  it("searches title, author and keyword, and combines filters", async () => {
    expect(await search({ q: "READING" })).toEqual(["Reading text", "Reading images"]);
    expect(await search({ q: "alpha", in: "author" })).toEqual(["Reading images"]);
    expect(await search({ q: "alpha", in: "title" })).toEqual([]);
    expect(await search({ q: "language", in: "keyword" })).toEqual(["Reading text"]);
    expect(await search({ q: "reading", year: "2022" })).toEqual(["Reading images"]);
    expect(await search({ type: "CONFERENCE_PAPER" })).toEqual(["Reading text"]);
    expect(await search({ sort: "oldest" })).toEqual(["Reading images", "Reading text"]);
  });
  it("ignores nonsense parameters", async () => {
    expect(await search({ year: "abc", type: "toString", page: "-3", sort: "'; DROP TABLE" })).toHaveLength(2);
  });
});
