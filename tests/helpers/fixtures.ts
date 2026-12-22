import type { Role } from "@/generated/prisma/enums";
import { hashPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import type { PublicationInput } from "@/lib/validations/publication";

export const PASSWORD = "correct-Horse-battery-9";
const cookies = () => (globalThis as unknown as { __request: { cookies: Map<string, string> } }).__request.cookies;
let n = 0;

export async function makeAdmin(role: Role = "SUPER_ADMIN", isActive = true) {
  n += 1;
  return prisma.admin.create({ data: { name: `${role} ${n}`, email: `user${n}@example.test`, role, isActive, passwordHash: await hashPassword(PASSWORD) } });
}
export async function signInAs(role: Role) {
  const admin = await makeAdmin(role);
  cookies().clear();
  await createSession(admin.id);
  return admin;
}
export const signOut = () => cookies().clear();

export const paper = (patch: Partial<PublicationInput> = {}): PublicationInput => ({
  title: "Test fixture paper", slug: "", abstract: "An abstract used only by the test suite.", description: "", authors: [{ name: "Test Author", affiliation: "" }],
  type: "JOURNAL_ARTICLE", journalName: "", conferenceName: "", publisher: "", publicationYear: 2024, publicationDate: "", volume: "", issue: "", pages: "", doi: "", isbn: "",
  areaIds: [], keywords: [], methodology: "", findings: "", references: "", pdfId: "", coverId: "", externalUrl: "", codeUrl: "", datasetUrl: "", metaTitle: "", metaDescription: "",
  status: "DRAFT", featured: false, publishedAt: "", ...patch,
});

/** Unwrap a successful action result, or fail the test with its message. */
export function ok<T>(r: { ok: true; data: T } | { ok: false; error: string; fieldErrors?: object }): T {
  if (!r.ok) throw new Error(`${r.error} ${JSON.stringify(r.fieldErrors ?? {})}`);
  return r.data;
}
