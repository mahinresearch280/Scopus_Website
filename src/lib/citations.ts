import type { PublicationType } from "@/generated/prisma/enums";

export interface Citable {
  slug: string;
  title: string;
  type: PublicationType;
  authors: string[];
  publicationYear: number;
  journalName?: string | null;
  conferenceName?: string | null;
  publisher?: string | null;
  volume?: string | null;
  issue?: string | null;
  pages?: string | null;
  doi?: string | null;
  isbn?: string | null;
  externalUrl?: string | null;
}

const SUFFIXES = /^(jr|sr|ii|iii|iv)\.?$/i;

/**
 * Split a display name into family and given names. Accepts "Family, Given" to override the guess,
 * which takes the last word as the family name.
 */
export function splitName(full: string): { family: string; given: string; suffix: string } {
  const name = full.trim().replace(/\s+/g, " ");
  if (name.includes(",")) {
    const [family, ...rest] = name.split(",").map((s) => s.trim());
    return { family, given: rest.join(" "), suffix: "" };
  }
  const parts = name.split(" ");
  const suffix = parts.length > 2 && SUFFIXES.test(parts[parts.length - 1]) ? parts.pop()! : "";
  const family = parts.pop() ?? "";
  return { family, given: parts.join(" "), suffix };
}

const initialsOf = (given: string) =>
  given.split(" ").filter(Boolean).map((part) => part.split("-").map((p) => `${p[0].toUpperCase()}.`).join("-")).join(" ");

const enDash = (pages: string) => pages.replace(/\s*[-–—]+\s*/g, "–");
const endWith = (text: string) => (/[.?!]$/.test(text) ? text : `${text}.`);
export const doiUrl = (doi: string) => `https://doi.org/${doi}`;
const linkOf = (p: Citable) => (p.doi ? doiUrl(p.doi) : p.externalUrl || "");

export function citeAPA(p: Citable): string {
  const names = p.authors.map((a) => {
    const { family, given, suffix } = splitName(a);
    return [given ? `${family}, ${initialsOf(given)}` : family, suffix].filter(Boolean).join(", ");
  });
  let authors = "";
  if (names.length === 1) authors = names[0];
  else if (names.length > 20) authors = `${names.slice(0, 19).join(", ")}, . . . ${names.at(-1)}`;
  else if (names.length > 1) authors = `${names.slice(0, -1).join(", ")}, & ${names.at(-1)}`;

  const year = `(${p.publicationYear}).`;
  const lead = authors ? `${endWith(authors)} ${year} ${endWith(p.title)}` : `${endWith(p.title)} ${year}`;
  let source = "";
  if (p.journalName) {
    source = p.journalName;
    if (p.volume) source += `, ${p.volume}${p.issue ? `(${p.issue})` : ""}`;
    else if (p.issue) source += `, (${p.issue})`;
    if (p.pages) source += `, ${enDash(p.pages)}`;
  } else if (p.conferenceName) {
    source = `In ${p.conferenceName}${p.pages ? ` (pp. ${enDash(p.pages)})` : ""}`;
    if (p.publisher) source += `. ${p.publisher}`;
  } else if (p.publisher) source = p.publisher;
  return [lead, source && endWith(source), linkOf(p)].filter(Boolean).join(" ");
}

export function citeMLA(p: Citable): string {
  const natural = (a: string) => {
    const { family, given, suffix } = splitName(a);
    return [given, family, suffix].filter(Boolean).join(" ");
  };
  let authors = "";
  if (p.authors.length) {
    const { family, given, suffix } = splitName(p.authors[0]);
    const first = [given ? `${family}, ${given}` : family, suffix].filter(Boolean).join(", ");
    if (p.authors.length === 1) authors = first;
    else if (p.authors.length === 2) authors = `${first}, and ${natural(p.authors[1])}`;
    else authors = `${first}, et al`;
  }
  const container = [
    p.journalName || p.conferenceName,
    !p.journalName && p.publisher,
    p.volume && `vol. ${p.volume}`,
    p.issue && `no. ${p.issue}`,
    String(p.publicationYear),
    p.pages && `pp. ${enDash(p.pages)}`,
    linkOf(p),
  ].filter(Boolean).join(", ");
  return [authors && endWith(authors), `“${endWith(p.title)}”`, `${container}.`].filter(Boolean).join(" ");
}

const BIB_TYPES: Record<PublicationType, string> = {
  JOURNAL_ARTICLE: "article",
  CONFERENCE_PAPER: "inproceedings",
  BOOK_CHAPTER: "incollection",
  BOOK: "book",
  PREPRINT: "misc",
  THESIS: "phdthesis",
  TECHNICAL_REPORT: "techreport",
  OTHER: "misc",
};

const LATEX: Record<string, string> = {
  "\\": "\\textbackslash{}", "{": "\\{", "}": "\\}", "&": "\\&", "%": "\\%", "$": "\\$", "#": "\\#", _: "\\_",
  "~": "\\textasciitilde{}", "^": "\\textasciicircum{}",
};
const tex = (s: string) => s.replace(/[\\{}&%$#_~^]/g, (c) => LATEX[c]);

export function citeBibTeX(p: Citable): string {
  const family = p.authors[0] ? splitName(p.authors[0]).family : "anon";
  const word = p.title.split(/\s+/).map((w) => w.replace(/[^a-z0-9]/gi, "")).find((w) => w.length > 3) ?? "paper";
  const ascii = (s: string) => s.normalize("NFKD").replace(/[^a-z0-9]/gi, "").toLowerCase();
  const key = `${ascii(family) || "anon"}${p.publicationYear}${ascii(word)}`;
  const container = p.type === "CONFERENCE_PAPER" || p.type === "BOOK_CHAPTER" ? "booktitle" : "journal";
  const fields: [string, string | null | undefined][] = [
    ["title", `{${tex(p.title)}}`],
    ["author", p.authors.map((a) => {
      const { family: f, given, suffix } = splitName(a);
      return tex([f, suffix, given].filter(Boolean).join(", "));
    }).join(" and ")],
    ["year", String(p.publicationYear)],
    [container, tex(p.journalName || p.conferenceName || "")],
    [p.type === "THESIS" ? "school" : p.type === "TECHNICAL_REPORT" ? "institution" : "publisher", tex(p.publisher ?? "")],
    ["volume", p.volume],
    ["number", p.issue],
    ["pages", p.pages?.replace(/\s*[-–—]+\s*/g, "--")],
    ["doi", p.doi],
    ["isbn", p.isbn],
    ["url", p.externalUrl],
  ];
  const body = fields.filter(([, v]) => v).map(([k, v]) => `  ${k} = {${v}}`).join(",\n");
  return `@${BIB_TYPES[p.type]}{${key},\n${body}\n}`;
}
