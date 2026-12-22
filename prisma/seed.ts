import "dotenv/config";
import { hashPassword } from "../src/lib/auth/password";
import { prisma } from "../src/lib/prisma";
import { SETTING_KEYS, SETTINGS } from "../src/lib/settings-schema";
import { slugify } from "../src/lib/slug";
import { createUserSchema } from "../src/lib/validations/admin";
import { CONFERENCE_RECORDS, RECRUITMENT_DRAFTS, RESEARCH_AREAS, TEAM } from "./seed-data";

const aoeDeadline = (date: string | null) => date ? new Date(`${date}T23:59:00-12:00`) : null;

const LEGACY_RECRUITMENT_TITLES: Record<string, string> = {
  "artificial-intelligence": "Explainable decision support for student advising",
  "machine-learning": "Early prediction of academic risk",
  "deep-learning": "Lightweight models for crop disease detection",
  "natural-language-processing": "Bangla misinformation detection",
  "computer-vision": "Road damage detection in Bangladesh",
  "data-science": "Air quality forecasting for Dhaka",
  "generative-ai": "Evaluating LLM answers in Bangla",
  "intelligent-systems": "Low-cost IoT flood alerting",
};

/** Safe to run again: it only fills in what is missing and never overwrites edits. */
async function main() {
  const existing = new Set((await prisma.websiteSetting.findMany({ select: { key: true } })).map((s) => s.key));
  const settings = SETTING_KEYS.filter((k) => !existing.has(k)).map((key) => ({ key, value: SETTINGS[key].initial }));
  if (settings.length) await prisma.websiteSetting.createMany({ data: settings });
  console.log(`Settings:       ${settings.length} added`);

  // Team and areas are only seeded into an empty table, so deleted entries do not come back.
  if ((await prisma.teamMember.count()) === 0) {
    await prisma.teamMember.createMany({
      data: TEAM.map((member) => ({ ...member, slug: slugify(member.name) })),
    });
    console.log(`Team members:   ${TEAM.length} added`);
  }
  if ((await prisma.researchArea.count()) === 0) {
    await prisma.researchArea.createMany({
      data: RESEARCH_AREAS.map(([name, icon, summary], i) => ({ name, icon, summary, slug: slugify(name), displayOrder: i + 1, published: true })),
    });
    console.log(`Research areas: ${RESEARCH_AREAS.length} added (edit the descriptions in the admin)`);
  }
  if ((await prisma.conference.count()) === 0) {
    const areaSlugs = [...new Set(CONFERENCE_RECORDS.flatMap((conference) => conference.areaSlugs))];
    const areas = await prisma.researchArea.findMany({ where: { slug: { in: areaSlugs } }, select: { id: true, slug: true } });
    const areaIds = new Map(areas.map((area) => [area.slug, area.id]));
    const missingArea = areaSlugs.find((slug) => !areaIds.has(slug));
    if (missingArea) throw new Error(`Missing research area for conference data: ${missingArea}`);
    await prisma.conference.createMany({
      data: CONFERENCE_RECORDS.map((conference) => ({
        slug: conference.slug,
        name: conference.name,
        trackName: conference.trackName,
        rank: conference.rank,
        officialUrl: conference.officialUrl,
        location: conference.location,
        conferenceStartDate: conference.conferenceStartDate,
        conferenceEndDate: conference.conferenceEndDate,
        enrollmentDeadlineAt: aoeDeadline(conference.enrollmentDeadline),
        abstractDeadlineAt: aoeDeadline(conference.abstractDeadline),
        paperDeadlineAt: aoeDeadline(conference.paperDeadline),
        commitDeadlineAt: aoeDeadline(conference.commitDeadline),
        notificationAt: aoeDeadline(conference.notification),
        pageLimit: conference.pageLimit,
        fee: conference.fee,
        reviewType: conference.reviewType,
        criteria: conference.criteria,
        submissionNotes: conference.submissionNotes,
        lastVerifiedAt: new Date("2026-12-22T00:00:00.000Z"),
        published: true,
      })),
    });
    const conferenceIds = new Map((await prisma.conference.findMany({ select: { id: true, slug: true } })).map((conference) => [conference.slug, conference.id]));
    const missingConference = CONFERENCE_RECORDS.find((conference) => !conferenceIds.has(conference.slug));
    if (missingConference) throw new Error(`Could not load seeded conference: ${missingConference.slug}`);
    await prisma.conferenceArea.createMany({
      data: CONFERENCE_RECORDS.flatMap((conference) => conference.areaSlugs.map((areaSlug) => {
        const conferenceId = conferenceIds.get(conference.slug);
        const areaId = areaIds.get(areaSlug);
        if (!conferenceId || !areaId) throw new Error(`Missing conference area relation: ${conference.slug} / ${areaSlug}`);
        return { conferenceId, areaId };
      })),
    });
    console.log(`Conferences:    ${CONFERENCE_RECORDS.length} verified records added`);
  }
  {
    const areas = await prisma.researchArea.findMany({
      where: { slug: { in: RECRUITMENT_DRAFTS.map((draft) => draft.areaSlug) } },
      select: { id: true, slug: true },
    });
    const areaIds = new Map(areas.map((area) => [area.slug, area.id]));
    let added = 0;
    let upgraded = 0;
    const areaOrders = new Map<string, number>();
    for (const draft of RECRUITMENT_DRAFTS) {
      const researchAreaId = areaIds.get(draft.areaSlug);
      if (!researchAreaId) throw new Error(`Missing research area for collaboration draft: ${draft.areaSlug}`);
      const displayOrder = (areaOrders.get(draft.areaSlug) ?? 0) + 1;
      areaOrders.set(draft.areaSlug, displayOrder);
      const slug = slugify(draft.title);
      if (await prisma.recruitmentProject.findUnique({ where: { slug }, select: { id: true } })) continue;

      const legacyTitle = LEGACY_RECRUITMENT_TITLES[draft.areaSlug];
      const legacy = displayOrder === 1 && legacyTitle
        ? await prisma.recruitmentProject.findFirst({
            where: {
              researchAreaId,
              title: legacyTitle,
              slug: slugify(legacyTitle),
              published: false,
              status: "CLOSED",
              positions: { none: {} },
              applications: { none: {} },
            },
            select: { id: true },
          })
        : null;
      if (legacy) {
        await prisma.recruitmentProject.update({
          where: { id: legacy.id },
          data: { title: draft.title, slug, displayOrder },
        });
        upgraded += 1;
      } else {
        await prisma.recruitmentProject.create({
          data: { slug, title: draft.title, researchAreaId, displayOrder },
        });
        added += 1;
      }
    }
    if (added || upgraded) {
      console.log(`Collaboration drafts: ${added} added, ${upgraded} untouched legacy drafts upgraded; all unpublished with no positions`);
    }
  }

  if (process.env.SEED_DEMO === "true") await seedDemo();
  await seedAdmin();
}

async function seedDemo() {
  const area = await prisma.researchArea.findFirst({ orderBy: { displayOrder: "asc" } });
  await prisma.project.upsert({
    where: { slug: "demo-project" },
    update: {},
    create: {
      slug: "demo-project", title: "Demo: Sample project", status: "PLANNED", published: true,
      summary: "This is sample content that shows how a project appears. It is not a real project. Delete it from the admin.",
      objectives: "Show how objectives are listed\nGive administrators something to edit",
      researchAreaId: area?.id,
    },
  });
  await prisma.announcement.upsert({
    where: { slug: "demo-announcement" },
    update: {},
    create: {
      slug: "demo-announcement", title: "Demo: Sample announcement", category: "Demo", authorName: "Website setup", published: true,
      publishedAt: new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`),
      content: "<p>This is sample content that shows how an announcement appears. Delete it from the admin.</p>",
    },
  });
  console.log("Demo content:   1 project and 1 announcement, both labelled “Demo”");
}

async function seedAdmin() {
  if (await prisma.admin.count({ where: { role: "SUPER_ADMIN" } })) {
    console.log("Super admin:    already exists, left unchanged");
    return;
  }
  const { SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD } = process.env;
  if (!SEED_ADMIN_EMAIL || !SEED_ADMIN_PASSWORD) {
    console.log("Super admin:    not created. Run `npm run admin:create` to add one.");
    return;
  }
  const parsed = createUserSchema.safeParse({
    name: SEED_ADMIN_NAME || "Site Administrator", email: SEED_ADMIN_EMAIL, password: SEED_ADMIN_PASSWORD, role: "SUPER_ADMIN",
  });
  if (!parsed.success) {
    throw new Error(`SEED_ADMIN_* is not valid:\n${parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n")}`);
  }
  const { password, ...data } = parsed.data;
  await prisma.admin.create({ data: { ...data, passwordHash: await hashPassword(password) } });
  console.log(`Super admin:    ${data.email} created. Now remove SEED_ADMIN_PASSWORD from .env.`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
