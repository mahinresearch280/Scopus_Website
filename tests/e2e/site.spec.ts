import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const OWNER = { email: "owner@example.test", password: "e2e-Owner-password-1" };
const EDITOR = { email: "editor@example.test", password: "e2e-Editor-password-1" };
const PDF = { name: "paper.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n") };
const PNG = { name: "cover.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64") };
const TITLE = "Automated test paper (not a real publication)";

async function signIn(page: Page, who = OWNER) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(who.email);
  await page.getByLabel("Password").fill(who.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Overview", level: 1 })).toBeVisible();
}
const toast = (page: Page, text: string) => expect(page.locator("[data-sonner-toast]").filter({ hasText: text }).first()).toBeVisible();
async function rowAction(page: Page, row: string, action: string) {
  await page.getByRole("button", { name: `Actions for ${row}` }).click();
  await page.getByRole("menuitem", { name: action, exact: true }).click();
}

test("the new site shows the real team and honest empty states", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Advancing Knowledge Through Innovation and Artificial Intelligence");
  for (const name of ["Mahin Bin Marfath", "Khan Muhammad Rifat", "Hassan Ferdous Amil"]) await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
  const counters = await page.getByLabel("The lab in numbers").locator("dd").allTextContents();
  expect(counters).not.toContain("0");
  expect(counters).toContain("8");
  expect(counters.length).toBeGreaterThan(0);
  await page.getByRole("link", { name: "Explore Our Research" }).click();
  await expect(page).toHaveURL(/\/publications$/);
});

test("every admin page sends visitors to sign in", async ({ page, request }) => {
  for (const path of ["", "/publications", "/publications/new", "/settings", "/users", "/activity", "/messages", "/team", "/projects", "/search", "/profile"]) {
    await page.goto(`/admin${path}`);
    await expect(page).toHaveURL(/\/admin\/login$/);
  }
  expect((await request.post("/api/admin/uploads", { headers: { origin: "http://localhost:3100" }, multipart: { kind: "PDF", file: PDF } })).status()).toBe(401);
  await page.getByLabel("Email").fill(OWNER.email);
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("do not match an active account")).toBeVisible();
});

test("a paper goes from form to public page, and edits and unpublishing follow", async ({ page, browser }) => {
  const visitor = await (await browser.newContext()).newPage();
  await signIn(page);
  await page.getByRole("link", { name: "New publication" }).click();

  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("Title is required.")).toBeVisible();

  await page.getByLabel("Paper title").fill(TITLE);
  await expect(page.getByLabel("URL", { exact: true })).toHaveValue("automated-test-paper-not-a-real-publication");
  await page.getByLabel("Abstract").fill("This text was written by an automated test.");
  await page.getByLabel("Add a team member").selectOption({ label: "Mahin Bin Marfath" });
  await page.getByRole("button", { name: "Add external author" }).click();
  await page.getByLabel("Author 2 name").fill("Test Coauthor");
  await page.getByLabel("Author 2 affiliation").fill("Test Institute");
  await page.getByRole("button", { name: "Move author 2 up" }).click();
  await page.getByLabel("Publication year").fill("2024");
  await page.getByLabel("Journal name").fill("Journal of Automated Tests");
  await page.getByLabel("Keywords").fill("testing, automation,");
  const findings = page.getByRole("textbox", { name: "Findings" });
  await findings.click();
  await page.keyboard.type("The form works.");
  await page.getByLabel("References").fill("First reference\nSecond reference");
  await page.getByLabel("Machine Learning").click();
  await page.getByLabel("Paper PDF").setInputFiles(PDF);
  await expect(page.getByRole("link", { name: /paper\.pdf/ })).toBeVisible();
  await page.getByLabel("Cover image").setInputFiles(PNG);
  await expect(page.getByAltText("Current image")).toBeVisible();

  await page.getByRole("button", { name: "Preview" }).click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: TITLE })).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Save draft" }).click();
  await toast(page, "Draft saved");
  const url = "/publications/automated-test-paper-not-a-real-publication";
  expect((await visitor.goto(url))?.status()).toBe(404);

  await rowAction(page, TITLE, "Publish");
  await toast(page, "Paper published");
  await visitor.goto("/publications");
  await visitor.getByRole("link", { name: TITLE }).click();
  await expect(visitor).toHaveURL(url);
  await expect(visitor.getByRole("heading", { level: 1 })).toHaveText(TITLE);
  await expect(visitor.locator("article header")).toContainText("Test Coauthor");
  await expect(visitor.locator("article header")).toContainText("Mahin Bin Marfath");
  await expect(visitor.getByText("The form works.")).toBeVisible();
  await expect(visitor.locator('meta[name="citation_title"]')).toHaveAttribute("content", TITLE);
  await visitor.getByRole("tab", { name: "BibTeX" }).click();
  await expect(visitor.getByText("@article{coauthor2024automated")).toBeVisible();
  const bib = visitor.waitForEvent("download");
  await visitor.getByRole("button", { name: "Download .bib" }).click();
  expect((await bib).suggestedFilename()).toMatch(/\.bib$/);
  const pdfUrl = await visitor.getByRole("link", { name: /Download PDF/ }).getAttribute("href");
  expect((await visitor.request.get(pdfUrl!)).status()).toBe(200);

  await visitor.goto("/publications");
  await visitor.getByLabel("Search publications").fill("coauthor");
  await visitor.getByLabel("Search in").selectOption("author");
  await expect(visitor.getByRole("link", { name: TITLE })).toBeVisible();
  await visitor.getByLabel("Publication type").selectOption("JOURNAL_ARTICLE");
  await expect(visitor).toHaveURL(/type=JOURNAL_ARTICLE/);
  await visitor.goto("/publications?q=nothing-matches-this");
  await expect(visitor.getByText("No publications match")).toBeVisible();

  await page.getByRole("link", { name: TITLE }).click();
  await page.getByLabel("Paper title").fill(`${TITLE}, revised`);
  await page.getByRole("button", { name: "Save changes" }).click();
  await toast(page, "Changes are live");
  await visitor.goto(url);
  await expect(visitor.getByRole("heading", { level: 1 })).toHaveText(`${TITLE}, revised`);

  await rowAction(page, `${TITLE}, revised`, "Unpublish");
  await toast(page, "Unpublished");
  expect((await visitor.goto(url))?.status()).toBe(404);
  expect((await visitor.request.get(pdfUrl!)).status()).toBe(404);
  await visitor.goto("/publications");
  await expect(visitor.getByText("No publications yet")).toBeVisible();

  await rowAction(page, `${TITLE}, revised`, "Publish");
  await toast(page, "Paper published");
});

test("research areas, projects, team members and announcements can be managed", async ({ page }) => {
  await signIn(page);

  await page.goto("/admin/research-areas/new");
  await page.getByLabel("Name").fill("Test Area");
  await page.getByLabel("Summary").fill("Made by a test.");
  await page.getByRole("switch", { name: "Published" }).click();
  await page.getByRole("button", { name: "Create research area" }).click();
  await toast(page, "Research area created");
  expect((await page.request.get("/research/test-area")).status()).toBe(200);
  await rowAction(page, "Test Area", "Unpublish");
  await toast(page, "Research area unpublished");
  expect((await page.request.get("/research/test-area")).status()).toBe(404);
  await rowAction(page, "Test Area", "Delete");
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await toast(page, "Research area deleted");

  await page.goto("/admin/projects/new");
  await page.getByLabel("Title").fill("Test Project");
  await page.getByLabel("Summary").fill("Made by a test.");
  await page.getByLabel("Start date").fill("2026-02-01");
  await page.getByLabel("End date").fill("2026-01-01");
  await page.getByLabel("Hassan Ferdous Amil").click();
  await page.getByLabel(TITLE).click();
  await page.getByRole("switch", { name: "Published" }).click();
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByText("The end date is before the start date.")).toBeVisible();
  await page.getByLabel("End date").fill("2026-12-01");
  await page.getByRole("button", { name: "Create project" }).click();
  await toast(page, "Project created");
  await rowAction(page, "Test Project", "Mark as ongoing");
  await toast(page, "Marked as ongoing");
  await page.goto("/projects/test-project");
  await expect(page.getByText("Ongoing")).toBeVisible();
  await expect(page.getByRole("link", { name: "Hassan Ferdous Amil" })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp("Automated test paper") }).first()).toBeVisible();

  await page.goto("/admin/team");
  await page.getByRole("link", { name: "Khan Muhammad Rifat" }).click();
  await page.getByLabel("LinkedIn URL").fill("javascript:alert(1)");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Enter a full address starting with https://")).toBeVisible();
  await page.getByLabel("LinkedIn URL").fill("");
  await page.getByLabel("Profile image").setInputFiles(PNG);
  await expect(page.getByAltText("Current image")).toBeVisible();
  await page.getByRole("button", { name: "Save changes" }).click();
  await toast(page, "Changes saved");
  await page.goto("/team/khan-muhammad-rifat");
  await expect(page.getByAltText("Portrait of Khan Muhammad Rifat")).toBeVisible();

  await page.goto("/admin/announcements/new");
  await page.getByLabel("Title").fill("Test Announcement");
  await page.getByRole("textbox", { name: "Content" }).click();
  await page.keyboard.type("Hello from a test.");
  await page.getByRole("switch", { name: "Published" }).click();
  await page.getByRole("button", { name: "Create announcement" }).click();
  await toast(page, "Announcement created");
  await page.goto("/announcements/test-announcement");
  await expect(page.getByText("Hello from a test.")).toBeVisible();
});

test("contact messages reach the dashboard", async ({ page, browser }) => {
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto("/contact");
  await visitor.getByRole("button", { name: "Send message" }).click();
  await expect(visitor.getByText("Your name is required.")).toBeVisible();
  await visitor.getByLabel("Full name").fill("Curious Visitor");
  await visitor.getByLabel("Email").fill("visitor@example.test");
  await visitor.getByLabel("Subject").fill("Question from a test");
  await visitor.getByLabel("Message", { exact: true }).fill("Is this form working?");
  await visitor.waitForTimeout(2600);
  await visitor.getByRole("button", { name: "Send message" }).click();
  await expect(visitor.getByRole("heading", { name: "Message received" })).toBeVisible();

  await signIn(page);
  await page.getByRole("button", { name: "Notifications, 1 unread" }).click();
  await page.getByRole("menuitem", { name: /Question from a test/ }).click();
  await expect(page.getByText("Is this form working?")).toBeVisible();
  await expect(page.getByRole("button", { name: "Notifications", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Archive" }).click();
  await toast(page, "Message archived");
  await page.getByLabel("Inbox").selectOption("archived");
  await expect(page.getByText("Question from a test").first()).toBeVisible();
});

test("settings change the site, and maintenance mode hides it from visitors", async ({ page, browser }) => {
  const visitor = await (await browser.newContext()).newPage();
  await signIn(page);
  await page.goto("/admin/settings");
  await page.getByRole("tab", { name: "Homepage" }).click();
  const heading = page.getByLabel("Hero heading");
  const original = await heading.inputValue();
  await heading.fill("Changed by a test");
  await page.getByRole("tab", { name: "General" }).click();
  await page.getByRole("switch", { name: "Maintenance mode" }).click();
  await page.getByRole("button", { name: "Save settings" }).click();
  await toast(page, "Settings saved");
  await visitor.goto("/publications");
  await expect(visitor.getByText("The website is being updated.")).toBeVisible();
  await expect(visitor.getByText(TITLE)).toHaveCount(0);
  await page.getByRole("switch", { name: "Maintenance mode" }).click();
  await page.getByRole("button", { name: "Save settings" }).click();
  await visitor.goto("/");
  await expect(visitor.getByRole("heading", { level: 1 })).toHaveText("Changed by a test");
  await page.getByRole("tab", { name: "Homepage" }).click();
  await heading.fill(original);
  await page.getByRole("button", { name: "Save settings" }).click();
});

test("an ADMIN cannot reach super admin pages", async ({ page, browser }) => {
  await signIn(page);
  await page.goto("/admin/users");
  await page.getByRole("button", { name: "Add admin user" }).click();
  await page.getByLabel("Name").fill("Test Editor");
  await page.getByLabel("Email").fill(EDITOR.email);
  await page.getByLabel("Temporary password").fill(EDITOR.password);
  await page.getByRole("button", { name: "Create user" }).click();
  await toast(page, "Admin user created");

  const editor = await (await browser.newContext()).newPage();
  await signIn(editor, EDITOR);
  await expect(editor.getByRole("navigation", { name: "Admin" }).getByRole("link", { name: "Website Settings" })).toHaveCount(0);
  for (const path of ["settings", "users", "activity"]) {
    await editor.goto(`/admin/${path}`);
    await expect(editor.getByText("Only super admins can open that page.")).toBeVisible();
  }
  await editor.goto("/admin/publications");
  await expect(editor.getByText(/Automated test paper/).first()).toBeVisible();

  await page.getByRole("button", { name: "Delete Test Editor" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete user" }).click();
  await toast(page, "Admin user deleted");
  await editor.goto("/admin/publications");
  await expect(editor).toHaveURL(/\/admin\/login$/);
});

const PUBLIC = ["/", "/about", "/research", "/research/machine-learning", "/publications", "/publications/automated-test-paper-not-a-real-publication", "/projects", "/projects/test-project", "/team", "/team/mahin-bin-marfath", "/announcements", "/announcements/test-announcement", "/contact", "/privacy", "/terms"];
const ADMIN = ["", "/publications", "/publications/new", "/research-areas", "/research-areas/new", "/projects", "/projects/new", "/team", "/team/new", "/announcements", "/announcements/new", "/messages", "/settings", "/users", "/activity", "/profile", "/search?q=test"].map((p) => `/admin${p}`);

test("every page fits phones, tablets and desktops, without errors", async ({ page }) => {
  test.setTimeout(240_000);
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(`${page.url()}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && problems.push(`${page.url()}: ${m.text()}`));
  await signIn(page);
  for (const width of [360, 768, 1360]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of [...PUBLIC, ...ADMIN]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (overflow > 0) problems.push(`${path} overflows by ${overflow}px at ${width}px`);
    }
  }
  expect(problems).toEqual([]);
});

test("pages meet WCAG A and AA checks that can be automated", async ({ page }) => {
  test.setTimeout(240_000);
  await signIn(page);
  const problems: string[] = [];
  for (const path of [...PUBLIC, ...ADMIN]) {
    await page.goto(path, { waitUntil: "networkidle" });
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    for (const v of violations) problems.push(`${path}: ${v.id} ${v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(" | ")}`);
  }
  expect(problems).toEqual([]);
});

test("the phone menu opens and navigates", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Research Areas" }).click();
  await expect(page).toHaveURL(/\/research$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
