-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_TeamMember" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'CORE_TEAM',
    "biography" TEXT,
    "academicInterests" TEXT,
    "researchInterests" TEXT,
    "qualifications" TEXT,
    "affiliation" TEXT,
    "email" TEXT,
    "linkedinUrl" TEXT,
    "scholarUrl" TEXT,
    "orcidUrl" TEXT,
    "websiteUrl" TEXT,
    "profileLinks" TEXT,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "photoId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "TeamMember_photoId_fkey" FOREIGN KEY ("photoId") REFERENCES "MediaFile" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_TeamMember" ("academicInterests", "affiliation", "biography", "createdAt", "designation", "displayOrder", "email", "id", "linkedinUrl", "name", "orcidUrl", "photoId", "qualifications", "researchInterests", "scholarUrl", "slug", "updatedAt", "websiteUrl") SELECT "academicInterests", "affiliation", "biography", "createdAt", "designation", "displayOrder", "email", "id", "linkedinUrl", "name", "orcidUrl", "photoId", "qualifications", "researchInterests", "scholarUrl", "slug", "updatedAt", "websiteUrl" FROM "TeamMember";
DROP TABLE "TeamMember";
ALTER TABLE "new_TeamMember" RENAME TO "TeamMember";
CREATE UNIQUE INDEX "TeamMember_slug_key" ON "TeamMember"("slug");
CREATE INDEX "TeamMember_displayOrder_idx" ON "TeamMember"("displayOrder");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
