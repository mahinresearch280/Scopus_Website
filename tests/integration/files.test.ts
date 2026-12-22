import { NextRequest } from "next/server";
import { existsSync, readdirSync } from "node:fs";
import sharp from "sharp";
import { beforeEach, describe, expect, it } from "vitest";
import { sendContactMessage } from "@/actions/contact";
import { createProject, deleteProject, setProjectPublished } from "@/actions/projects";
import { createPublication, deletePublication, setPublicationStatus } from "@/actions/publications";
import { createResearchArea, deleteResearchArea } from "@/actions/research-areas";
import { POST } from "@/app/api/admin/uploads/route";
import { GET } from "@/app/files/[id]/route";
import { prisma } from "@/lib/prisma";
import { LocalStorage } from "@/lib/storage/local";
import { ok, paper, signInAs, signOut } from "../helpers/fixtures";

const PDF = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n");
const MP4 = Buffer.alloc(24);
MP4.writeUInt32BE(24, 0);
MP4.write("ftyp", 4, "ascii");
MP4.write("isom", 8, "ascii");
const stored = () => (existsSync(process.env.UPLOAD_DIR!) ? readdirSync(process.env.UPLOAD_DIR!, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => f.name) : []);

async function upload(data: Buffer, name: string, kind: string, origin = "http://localhost:3000") {
  const body = new FormData();
  body.set("kind", kind);
  body.set("file", new File([new Uint8Array(data)], name));
  const probe = new Request("http://localhost:3000/api/admin/uploads", { method: "POST", body });
  const bytes = await probe.arrayBuffer();
  const headers = { origin, host: "localhost:3000", "content-type": probe.headers.get("content-type")!, "content-length": String(bytes.byteLength) };
  const response = await POST(new NextRequest("http://localhost:3000/api/admin/uploads", { method: "POST", body: bytes, headers }));
  return { status: response.status, body: await response.json() };
}
const download = (id: string, headers = {}) => GET(new NextRequest(`http://localhost:3000/files/${id}`, { headers }), { params: Promise.resolve({ id }) });

beforeEach(async () => {
  await prisma.rateLimit.deleteMany();
  await signInAs("ADMIN");
});

describe("uploads", () => {
  it("needs a session and a same-origin request", async () => {
    expect((await upload(PDF, "a.pdf", "PDF", "https://evil.example")).status).toBe(403);
    signOut();
    expect((await upload(PDF, "a.pdf", "PDF")).status).toBe(401);
  });
  it("checks the contents, not the file name", async () => {
    expect((await upload(Buffer.from("<html>not a pdf</html>"), "paper.pdf", "PDF")).status).toBe(422);
    expect((await upload(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'), "x.png", "IMAGE")).status).toBe(422);
    expect((await upload(Buffer.alloc(6 * 1024 * 1024), "big.png", "IMAGE")).status).toBe(422);
    expect(await prisma.mediaFile.count()).toBe(0);
  });
  it("stores under a random name and re-encodes images", async () => {
    const png = await sharp({ create: { width: 20, height: 10, channels: 3, background: "#3157d5" } }).png().toBuffer();
    const { status, body } = await upload(png, "../../../etc/passwd.png", "IMAGE");
    expect(status).toBe(201);
    const file = await prisma.mediaFile.findUniqueOrThrow({ where: { id: body.id } });
    expect(file.key).toMatch(/^image\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.webp$/);
    expect(file.originalName).not.toMatch(/[\\/]/);
    expect((await download(body.id)).headers.get("content-type")).toBe("image/webp");
  });
  it("cannot be made to leave the upload folder", async () => {
    const s = new LocalStorage(process.env.UPLOAD_DIR!);
    for (const key of ["../secret", "pdf/../../secret", "/etc/passwd", "pdf\\..\\x"]) await expect(s.read(key)).rejects.toThrow("Invalid storage key");
  });
});

describe("downloads", () => {
  it("serves project materials only after the project is published", async () => {
    const { body } = await upload(PDF, "poster.pdf", "PDF");
    const project = ok(await createProject({
      title: "Material test project",
      slug: "material-test-project",
      summary: "A project with a supporting file.",
      description: "",
      objectives: "",
      status: "PLANNED",
      researchAreaId: "",
      startDate: "",
      endDate: "",
      memberIds: [],
      publicationIds: [],
      coverId: "",
      published: false,
      researchVideos: [],
      materials: [{ title: "Research poster", description: "", mediaKind: "PDF", fileId: body.id, displayOrder: 0 }],
    }));
    signOut();
    expect((await download(body.id)).status).toBe(404);

    await signInAs("ADMIN");
    ok(await setProjectPublished({ id: project.id, published: true }));
    signOut();
    const response = await download(body.id, { range: "bytes=0-4" });
    expect([response.status, await response.text()]).toEqual([206, "%PDF-"]);

    await signInAs("ADMIN");
    ok(await deleteProject({ id: project.id }));
    expect((await download(body.id)).status).toBe(404);
  });

  it("serves a video only when its research area and video are published", async () => {
    const { status, body } = await upload(MP4, "demo.mp4", "VIDEO");
    expect(status).toBe(201);
    expect(await prisma.mediaFile.findUniqueOrThrow({ where: { id: body.id } })).toMatchObject({ kind: "VIDEO", mimeType: "video/mp4" });
    signOut();
    expect((await download(body.id)).status).toBe(404);

    await signInAs("ADMIN");
    const area = ok(await createResearchArea({
      name: "Video test track",
      slug: "video-test-track",
      summary: "A test research track.",
      description: "",
      icon: "sparkles",
      coverId: "",
      displayOrder: 0,
      published: true,
      researchVideos: [{
        title: "Test research video",
        description: "",
        externalUrl: "",
        videoFileId: body.id,
        thumbnailId: "",
        displayOrder: 0,
        published: true,
      }],
    }));
    signOut();
    const response = await download(body.id, { range: "bytes=0-7" });
    expect([response.status, response.headers.get("content-type"), response.headers.get("content-range")]).toEqual([206, "video/mp4", "bytes 0-7/24"]);

    await signInAs("ADMIN");
    ok(await deleteResearchArea({ id: area.id }));
    expect((await download(body.id)).status).toBe(404);
  });

  it("serves a PDF to the public only while its paper is published", async () => {
    const { body } = await upload(PDF, "paper.pdf", "PDF");
    const { id, slug } = ok(await createPublication(paper({ title: "With PDF", pdfId: body.id })));
    expect((await download(body.id)).status).toBe(200);
    signOut();
    expect((await download(body.id)).status).toBe(404);

    await signInAs("ADMIN");
    ok(await setPublicationStatus({ id, status: "PUBLISHED" }));
    signOut();
    const response = await download(body.id);
    expect(response.headers.get("content-disposition")).toContain(`${slug}.pdf`);
    expect(Buffer.from(await response.arrayBuffer()).equals(PDF)).toBe(true);
    const part = await download(body.id, { range: "bytes=0-4" });
    expect([part.status, await part.text()]).toEqual([206, "%PDF-"]);
    expect((await download(body.id, { range: "bytes=9999-" })).status).toBe(416);

    await signInAs("ADMIN");
    const before = stored().length;
    ok(await deletePublication({ id }));
    expect(stored().length).toBe(before - 1);
    expect((await download(body.id)).status).toBe(404);
  });
  it("rejects an image attached as a PDF", async () => {
    const png = await sharp({ create: { width: 2, height: 2, channels: 3, background: "red" } }).png().toBuffer();
    const { body } = await upload(png, "a.png", "IMAGE");
    expect(await createPublication(paper({ pdfId: body.id }))).toMatchObject({ ok: false, fieldErrors: { pdfId: expect.any(String) } });
  });
});

describe("contact form", () => {
  const message = (patch = {}) => ({ name: "Visitor", email: "visitor@example.test", subject: "Hello", message: "A message for the lab.", website: "", startedAt: Date.now() - 10_000, ...patch });
  it("stores valid messages and validates on the server", async () => {
    const result = await sendContactMessage(message());
    expect(ok(result)).toEqual({ enabled: false, labNotified: false, senderAcknowledged: false });
    expect(await prisma.contactMessage.count()).toBe(1);
    expect(await sendContactMessage(message({ email: "nope" }))).toMatchObject({ ok: false, fieldErrors: { email: expect.any(String) } });
  });
  it("quietly drops bots and limits repeat senders", async () => {
    await prisma.contactMessage.deleteMany();
    ok(await sendContactMessage(message({ website: "https://spam.example" })));
    ok(await sendContactMessage(message({ startedAt: Date.now() })));
    expect(await prisma.contactMessage.count()).toBe(0);
    for (let i = 0; i < 5; i++) ok(await sendContactMessage(message()));
    expect(await sendContactMessage(message())).toMatchObject({ ok: false, error: expect.stringContaining("Too many") });
  });
});
