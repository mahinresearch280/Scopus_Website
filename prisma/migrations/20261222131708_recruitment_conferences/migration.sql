-- CreateTable
CREATE TABLE "Conference" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "trackName" TEXT,
    "rank" TEXT NOT NULL,
    "officialUrl" TEXT NOT NULL,
    "location" TEXT,
    "conferenceStartDate" TEXT,
    "conferenceEndDate" TEXT,
    "abstractDeadlineAt" DATETIME,
    "paperDeadlineAt" DATETIME,
    "commitDeadlineAt" DATETIME,
    "notificationAt" DATETIME,
    "pageLimit" TEXT,
    "fee" TEXT,
    "reviewType" TEXT,
    "criteria" TEXT,
    "submissionNotes" TEXT,
    "lastVerifiedAt" DATETIME,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ConferenceArea" (
    "conferenceId" TEXT NOT NULL,
    "areaId" TEXT NOT NULL,

    PRIMARY KEY ("conferenceId", "areaId"),
    CONSTRAINT "ConferenceArea_conferenceId_fkey" FOREIGN KEY ("conferenceId") REFERENCES "Conference" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ConferenceArea_areaId_fkey" FOREIGN KEY ("areaId") REFERENCES "ResearchArea" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RecruitmentProject" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "problemSummary" TEXT,
    "objectives" TEXT,
    "expectedContribution" TEXT,
    "requiredSkills" TEXT,
    "weeklyHours" INTEGER,
    "internalDeadlineAt" DATETIME,
    "recruitmentClosesAt" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'CLOSED',
    "published" BOOLEAN NOT NULL DEFAULT false,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "researchAreaId" TEXT NOT NULL,
    "targetConferenceId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "RecruitmentProject_researchAreaId_fkey" FOREIGN KEY ("researchAreaId") REFERENCES "ResearchArea" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "RecruitmentProject_targetConferenceId_fkey" FOREIGN KEY ("targetConferenceId") REFERENCES "Conference" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuthorPosition" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "recruitmentProjectId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "displayName" TEXT,
    "displayRole" TEXT,
    "responsibility" TEXT,
    "listedConsent" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "filledByApplicationId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "AuthorPosition_recruitmentProjectId_fkey" FOREIGN KEY ("recruitmentProjectId") REFERENCES "RecruitmentProject" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AuthorPosition_filledByApplicationId_fkey" FOREIGN KEY ("filledByApplicationId") REFERENCES "ResearchApplication" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ResearchApplication" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "recruitmentProjectId" TEXT NOT NULL,
    "positionId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailNormalized" TEXT NOT NULL,
    "phone" TEXT,
    "institution" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,
    "skills" TEXT NOT NULL,
    "weeklyHours" INTEGER NOT NULL,
    "motivation" TEXT NOT NULL,
    "githubUrl" TEXT,
    "scholarUrl" TEXT,
    "cvId" TEXT NOT NULL,
    "consentAt" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "privateNotes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ResearchApplication_recruitmentProjectId_fkey" FOREIGN KEY ("recruitmentProjectId") REFERENCES "RecruitmentProject" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ResearchApplication_positionId_fkey" FOREIGN KEY ("positionId") REFERENCES "AuthorPosition" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ResearchApplication_cvId_fkey" FOREIGN KEY ("cvId") REFERENCES "MediaFile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Conference_slug_key" ON "Conference"("slug");

-- CreateIndex
CREATE INDEX "Conference_published_rank_idx" ON "Conference"("published", "rank");

-- CreateIndex
CREATE INDEX "Conference_paperDeadlineAt_idx" ON "Conference"("paperDeadlineAt");

-- CreateIndex
CREATE INDEX "ConferenceArea_areaId_idx" ON "ConferenceArea"("areaId");

-- CreateIndex
CREATE UNIQUE INDEX "RecruitmentProject_slug_key" ON "RecruitmentProject"("slug");

-- CreateIndex
CREATE INDEX "RecruitmentProject_researchAreaId_published_status_displayOrder_idx" ON "RecruitmentProject"("researchAreaId", "published", "status", "displayOrder");

-- CreateIndex
CREATE INDEX "RecruitmentProject_targetConferenceId_idx" ON "RecruitmentProject"("targetConferenceId");

-- CreateIndex
CREATE UNIQUE INDEX "AuthorPosition_filledByApplicationId_key" ON "AuthorPosition"("filledByApplicationId");

-- CreateIndex
CREATE INDEX "AuthorPosition_recruitmentProjectId_status_idx" ON "AuthorPosition"("recruitmentProjectId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "AuthorPosition_recruitmentProjectId_number_key" ON "AuthorPosition"("recruitmentProjectId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchApplication_cvId_key" ON "ResearchApplication"("cvId");

-- CreateIndex
CREATE INDEX "ResearchApplication_recruitmentProjectId_status_createdAt_idx" ON "ResearchApplication"("recruitmentProjectId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "ResearchApplication_positionId_status_idx" ON "ResearchApplication"("positionId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "ResearchApplication_positionId_emailNormalized_key" ON "ResearchApplication"("positionId", "emailNormalized");
