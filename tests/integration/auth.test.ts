import { beforeEach, describe, expect, it } from "vitest";
import { changePassword, login, logout } from "@/actions/auth";
import { deletePublication } from "@/actions/publications";
import { createUser, deleteUser, updateUser } from "@/actions/users";
import { saveSettings } from "@/actions/settings";
import { deleteMessage, setMessageRead } from "@/actions/messages";
import { createResearchArea } from "@/actions/research-areas";
import { requireAdmin } from "@/lib/auth/guard";
import { readSession, SESSION_COOKIE } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { INITIAL_SETTINGS } from "@/lib/settings-schema";
import { makeAdmin, ok, PASSWORD, signInAs, signOut } from "../helpers/fixtures";
import { request } from "../helpers/setup";

beforeEach(async () => {
  signOut();
  await prisma.rateLimit.deleteMany();
});

describe("sign in", () => {
  it("starts a session and stores only a hash of its token", async () => {
    const admin = await makeAdmin();
    ok(await login({ email: admin.email.toUpperCase(), password: PASSWORD }));
    expect((await readSession())?.id).toBe(admin.id);
    const token = request.cookies.get(SESSION_COOKIE)!;
    expect((await prisma.session.findMany()).some((s) => s.tokenHash === token)).toBe(false);
    expect(admin.passwordHash).toMatch(/^\$argon2id\$/);
  });
  it("gives the same answer for a wrong password, unknown email and inactive account", async () => {
    const admin = await makeAdmin();
    const inactive = await makeAdmin("ADMIN", false);
    const results = [
      await login({ email: admin.email, password: "wrong" }), await login({ email: "nobody@example.test", password: PASSWORD }), await login({ email: inactive.email, password: PASSWORD }),
    ];
    expect(new Set(results.map((r) => !r.ok && r.error)).size).toBe(1);
    expect(await readSession()).toBeNull();
  });
  it("locks an account after repeated failures, even for the right password", async () => {
    const admin = await makeAdmin();
    for (let i = 0; i < 8; i++) await login({ email: admin.email, password: "wrong" });
    const result = await login({ email: admin.email, password: PASSWORD });
    expect(result).toMatchObject({ ok: false, error: expect.stringContaining("Too many attempts") });
  });
  it("ends the session on the server at sign-out", async () => {
    await signInAs("ADMIN");
    const token = request.cookies.get(SESSION_COOKIE)!;
    await expect(logout()).rejects.toThrow("REDIRECT /admin/login");
    request.cookies.set(SESSION_COOKIE, token);
    expect(await readSession()).toBeNull();
  });
  it("rejects expired and forged sessions", async () => {
    const admin = await signInAs("ADMIN");
    await prisma.session.updateMany({ where: { adminId: admin.id }, data: { expiresAt: new Date(0) } });
    expect(await readSession()).toBeNull();
    request.cookies.set(SESSION_COOKIE, "forged");
    expect(await readSession()).toBeNull();
  });
  it("changes a password only with the current one, and signs out other sessions", async () => {
    const admin = await signInAs("ADMIN");
    await prisma.session.create({ data: { adminId: admin.id, tokenHash: "other", expiresAt: new Date(Date.now() + 1e6) } });
    const next = { newPassword: "another-Good-pass-77", confirmPassword: "another-Good-pass-77" };
    expect(await changePassword({ currentPassword: "wrong", ...next })).toMatchObject({ ok: false, fieldErrors: { currentPassword: expect.any(String) } });
    ok(await changePassword({ currentPassword: PASSWORD, ...next }));
    expect(await prisma.session.count({ where: { adminId: admin.id } })).toBe(1);
    expect(await readSession()).not.toBeNull();
  });
});

describe("authorisation", () => {
  it("refuses every kind of change without a session", async () => {
    const area = { name: "X", slug: "", summary: "x", description: "", icon: "cpu", coverId: "", displayOrder: 0, published: true };
    for (const result of [await createResearchArea(area), await deletePublication({ id: "x" }), await saveSettings(INITIAL_SETTINGS), await deleteUser({ id: "x" })]) {
      expect(result).toMatchObject({ ok: false, error: expect.stringContaining("session has ended") });
    }
    expect(await prisma.researchArea.count()).toBe(0);
    await expect(requireAdmin()).rejects.toThrow("REDIRECT /admin/login");
  });
  it("stops ADMIN from changing settings, users and deleting messages", async () => {
    await signInAs("ADMIN");
    const message = await prisma.contactMessage.create({ data: { name: "A", email: "a@example.test", subject: "S", message: "M" } });
    const denied = { ok: false, error: "Your role does not allow this." };
    expect(await saveSettings(INITIAL_SETTINGS)).toMatchObject(denied);
    expect(await createUser({ name: "X", email: "x@example.test", role: "SUPER_ADMIN", password: PASSWORD })).toMatchObject(denied);
    expect(await deleteMessage({ id: message.id })).toMatchObject(denied);
    ok(await setMessageRead({ id: message.id, isRead: true }));
    await expect(requireAdmin("users:manage")).rejects.toThrow("REDIRECT /admin?denied=1");
  });
  it("lets SUPER_ADMIN manage users and revokes access at once", async () => {
    const me = await signInAs("SUPER_ADMIN");
    ok(await createUser({ name: "New", email: "new@example.test", role: "ADMIN", password: PASSWORD }));
    const user = await prisma.admin.findUniqueOrThrow({ where: { email: "new@example.test" } });
    await prisma.session.create({ data: { adminId: user.id, tokenHash: "theirs", expiresAt: new Date(Date.now() + 1e6) } });
    ok(await updateUser({ id: user.id, name: "New", email: user.email, role: "ADMIN", isActive: false, password: "" }));
    expect(await prisma.session.count({ where: { adminId: user.id } })).toBe(0);
    ok(await deleteUser({ id: user.id }));
    expect(await deleteUser({ id: me.id })).toMatchObject({ ok: false });
    expect(await updateUser({ id: me.id, name: me.name, email: me.email, role: "ADMIN", isActive: true, password: "" })).toMatchObject({ ok: false });
  });
});
