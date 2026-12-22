-- CreateTable
CREATE TABLE "ResearchVideo" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "externalUrl" TEXT,
    "videoFileId" TEXT,
    "thumbnailId" TEXT,
    "researchAreaId" TEXT,
    "projectId" TEXT,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ResearchVideo_videoFileId_fkey" FOREIGN KEY ("videoFileId") REFERENCES "MediaFile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ResearchVideo_thumbnailId_fkey" FOREIGN KEY ("thumbnailId") REFERENCES "MediaFile" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ResearchVideo_researchAreaId_fkey" FOREIGN KEY ("researchAreaId") REFERENCES "ResearchArea" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ResearchVideo_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ProjectMaterial" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "fileId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProjectMaterial_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "MediaFile" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ProjectMaterial_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "ResearchVideo_videoFileId_key" ON "ResearchVideo"("videoFileId");

-- CreateIndex
CREATE INDEX "ResearchVideo_researchAreaId_published_displayOrder_idx" ON "ResearchVideo"("researchAreaId", "published", "displayOrder");

-- CreateIndex
CREATE INDEX "ResearchVideo_projectId_published_displayOrder_idx" ON "ResearchVideo"("projectId", "published", "displayOrder");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectMaterial_fileId_key" ON "ProjectMaterial"("fileId");

-- CreateIndex
CREATE INDEX "ProjectMaterial_projectId_displayOrder_idx" ON "ProjectMaterial"("projectId", "displayOrder");
