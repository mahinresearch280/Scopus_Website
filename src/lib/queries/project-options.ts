import "server-only";
import { PUBLICATION_STATUS_LABELS } from "../format";
import { prisma } from "../prisma";

/** Pickers for the project form. */
export async function getProjectFormOptions() {
  const [areas, members, publications] = await Promise.all([
    prisma.researchArea.findMany({ orderBy: [{ displayOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
    prisma.teamMember.findMany({ orderBy: [{ displayOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, designation: true } }),
    prisma.publication.findMany({ orderBy: [{ publicationYear: "desc" }, { title: "asc" }], select: { id: true, title: true, publicationYear: true, status: true } }),
  ]);
  return {
    areas: areas.map((a) => ({ value: a.id, label: a.name })),
    members: members.map((m) => ({ id: m.id, label: m.name, detail: m.designation })),
    publications: publications.map((p) => ({ id: p.id, label: p.title, detail: p.status === "PUBLISHED" ? String(p.publicationYear) : `${p.publicationYear}, ${PUBLICATION_STATUS_LABELS[p.status].toLowerCase()}` })),
  };
}
