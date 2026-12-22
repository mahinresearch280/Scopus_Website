import { describe, expect, it } from "vitest";
import { can, PERMISSIONS } from "@/lib/auth/permissions";
import { citeAPA, citeBibTeX, citeMLA, splitName, type Citable } from "@/lib/citations";
import { formatAoeDeadline } from "@/lib/format";
import { sanitizeRichText } from "@/lib/sanitize";
import { slugify, uniqueSlug } from "@/lib/slug";
import { publicationSchema } from "@/lib/validations/publication";
import { researchAreaSchema, teamMemberSchema } from "@/lib/validations/content";
import { applicationSchema } from "@/lib/validations/application";
import { optionalAoeDate } from "@/lib/validations/common";
import { getVideoEmbedUrl } from "@/lib/video-url";
import { paper } from "../helpers/fixtures";

const article: Citable = {
  slug: "x", title: "A study of things", type: "JOURNAL_ARTICLE", authors: ["Ada Maria Example", "Ben Sample"], publicationYear: 2023,
  journalName: "Journal of Tests", volume: "4", issue: "2", pages: "10-18", doi: "10.1234/abc",
};

describe("citations", () => {
  it("formats APA", () => {
    expect(citeAPA(article)).toBe("Example, A. M., & Sample, B. (2023). A study of things. Journal of Tests, 4(2), 10–18. https://doi.org/10.1234/abc");
  });
  it("formats MLA, shortening three or more authors", () => {
    expect(citeMLA(article)).toBe("Example, Ada Maria, and Ben Sample. “A study of things.” Journal of Tests, vol. 4, no. 2, 2023, pp. 10–18, https://doi.org/10.1234/abc.");
    expect(citeMLA({ ...article, authors: ["A One", "B Two", "C Three"] })).toMatch(/^One, A, et al\. /);
  });
  it("formats BibTeX and escapes special characters", () => {
    const bib = citeBibTeX({ ...article, title: "Cats & dogs: 100%", type: "CONFERENCE_PAPER", journalName: null, conferenceName: "TestConf" });
    expect(bib).toContain("@inproceedings{example2023cats,");
    expect(bib).toContain("title = {{Cats \\& dogs: 100\\%}}");
    expect(bib).toContain("booktitle = {TestConf}");
    expect(bib).toContain("pages = {10--18}");
  });
  it("copes with missing details", () => {
    const bare: Citable = { slug: "x", title: "Only a title", type: "OTHER", authors: [], publicationYear: 2020 };
    expect(citeAPA(bare)).toBe("Only a title. (2020).");
    expect(citeMLA(bare)).toBe("“Only a title.” 2020.");
    expect(citeBibTeX(bare)).not.toContain("author");
  });
  it("accepts an explicit family name", () => {
    expect(splitName("Bin Example, Omar")).toEqual({ family: "Bin Example", given: "Omar", suffix: "" });
  });
});

describe("sanitizeRichText", () => {
  it("removes scripts, event handlers and unsafe links but keeps formatting", () => {
    const html = sanitizeRichText('<p onclick="x()">Hi <strong>there</strong><script>alert(1)</script><a href="javascript:alert(1)">x</a><img src=x onerror=alert(1)></p>');
    expect(html).toContain("<strong>there</strong>");
    expect(html).not.toMatch(/script|onclick|onerror|javascript|<img/);
  });
  it("treats empty markup as no content", () => expect(sanitizeRichText("<p> </p>")).toBeNull());
});

describe("slugs", () => {
  it("handles accents, punctuation and length", () => {
    expect(slugify("  Déjà vu: the AI's 2nd act! ")).toBe("deja-vu-the-ais-2nd-act");
    expect(slugify("word ".repeat(60)).length).toBeLessThanOrEqual(90);
  });
  it("numbers duplicates and survives titles without Latin letters", async () => {
    const taken = new Set(["paper", "paper-2", "untitled"]);
    expect(await uniqueSlug("Paper", async (s) => taken.has(s))).toBe("paper-3");
    expect(await uniqueSlug("গবেষণা", async (s) => taken.has(s))).toBe("untitled-2");
  });
});

describe("permissions", () => {
  it("gives ADMIN content and messages only", () => {
    expect(Object.keys(PERMISSIONS).filter((p) => can("ADMIN", p as keyof typeof PERMISSIONS))).toEqual(["content:manage", "messages:manage"]);
  });
});

describe("publication validation", () => {
  const errors = (patch: object) => publicationSchema.safeParse(paper(patch)).error?.issues.map((i) => i.path.join(".")) ?? [];
  it("lets drafts be incomplete but not published papers", () => {
    expect(errors({ abstract: "", authors: [] })).toEqual([]);
    expect(errors({ status: "PUBLISHED", abstract: "", authors: [] })).toEqual(["abstract", "authors"]);
  });
  it("normalises DOIs and rejects malformed values", () => {
    expect(publicationSchema.parse(paper({ doi: "https://doi.org/10.1234/ABC" })).doi).toBe("10.1234/abc");
    expect(errors({ doi: "not-a-doi" })).toEqual(["doi"]);
    expect(errors({ externalUrl: "javascript:alert(1)" })).toEqual(["externalUrl"]);
    expect(errors({ slug: "Not A Slug" })).toEqual(["slug"]);
    expect(errors({ publicationDate: "2024-02-31" })).toEqual(["publicationDate"]);
    expect(errors({ publicationDate: "2022-05-01" })).toEqual(["publicationDate"]);
  });
});

describe("team member profile links", () => {
  const profile = (profileLinks: string) => ({
    name: "Lab Person",
    slug: "lab-person",
    designation: "Researcher",
    category: "CORE_TEAM",
    displayOrder: 0,
    profileLinks,
  });

  it("accepts labeled web links", () => {
    expect(teamMemberSchema.safeParse(profile("ResearchGate | https://researchgate.net/profile/example")).success).toBe(true);
  });

  it("rejects unsafe or unlabeled links", () => {
    expect(teamMemberSchema.safeParse(profile("Profile | javascript:alert(1)")).success).toBe(false);
    expect(teamMemberSchema.safeParse(profile("https://example.com")).success).toBe(false);
  });
});

describe("research video validation", () => {
  const area = (video: object) => ({
    name: "Video test area",
    slug: "video-test-area",
    summary: "Area summary",
    description: "",
    icon: "sparkles",
    coverId: "",
    displayOrder: 0,
    published: true,
    researchVideos: [{
      title: "Research demonstration",
      description: "",
      externalUrl: "https://youtu.be/abcdefghijk",
      videoFileId: "",
      thumbnailId: "",
      displayOrder: 0,
      published: true,
      ...video,
    }],
  });

  it("embeds only recognized YouTube and Vimeo URL forms", () => {
    expect(getVideoEmbedUrl("https://www.youtube.com/watch?v=abcdefghijk")).toBe("https://www.youtube-nocookie.com/embed/abcdefghijk");
    expect(getVideoEmbedUrl("https://vimeo.com/12345678")).toBe("https://player.vimeo.com/video/12345678");
    expect(getVideoEmbedUrl("https://example.com/watch?v=abcdefghijk")).toBeNull();
    expect(getVideoEmbedUrl("javascript:alert(1)")).toBeNull();
  });

  it("requires exactly one video source and defaults track video lists to empty", () => {
    expect(researchAreaSchema.safeParse(area({})).success).toBe(true);
    expect(researchAreaSchema.safeParse(area({ externalUrl: "", videoFileId: "" })).success).toBe(false);
    expect(researchAreaSchema.safeParse(area({ videoFileId: "video-id" })).success).toBe(false);
    const result = researchAreaSchema.safeParse({ ...area({}), researchVideos: undefined });
    expect(result.success && result.data.researchVideos).toEqual([]);
  });
});

describe("research application validation", () => {
  const application = (patch: Record<string, unknown> = {}) => ({
    name: "Research Applicant",
    email: "applicant@example.edu",
    phone: "",
    institution: "Example University",
    department: "Computer Science",
    academicYear: "Year 3",
    projectId: "project-id",
    positionId: "position-id",
    skills: "Python, research methods",
    weeklyHours: "8",
    motivation: "I am interested in this research.",
    githubUrl: "",
    scholarUrl: "",
    consent: true,
    website: "",
    startedAt: String(Date.now()),
    ...patch,
  });

  it("accepts 200 motivation words and rejects the 201st", () => {
    expect(applicationSchema.safeParse(application({ motivation: "word ".repeat(200) })).success).toBe(true);
    const result = applicationSchema.safeParse(application({ motivation: "word ".repeat(201) }));
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0]?.path).toEqual(["motivation"]);
  });

  it("requires consent, valid profile URLs, and a feasible weekly-hours value", () => {
    expect(applicationSchema.safeParse(application({ consent: false })).success).toBe(false);
    expect(applicationSchema.safeParse(application({ githubUrl: "javascript:alert(1)" })).success).toBe(false);
    expect(applicationSchema.safeParse(application({ weeklyHours: "169" })).success).toBe(false);
  });
});

describe("conference AoE deadlines", () => {
  it("stores an AoE calendar deadline at 23:59 and displays the matching Dhaka time", () => {
    const deadline = optionalAoeDate.parse("2027-01-04");
    expect(deadline?.toISOString()).toBe("2027-01-05T11:59:00.000Z");
    if (!deadline) throw new Error("Expected parsed deadline.");
    expect(formatAoeDeadline(deadline)).toEqual({
      aoe: "4 Jan 2027, 23:59",
      dhaka: "5 Jan 2027, 17:59",
    });
  });

  it("rejects impossible calendar dates", () => {
    expect(optionalAoeDate.safeParse("2027-02-29").success).toBe(false);
  });
});
