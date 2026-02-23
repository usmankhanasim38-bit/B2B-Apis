-- CreateTable
CREATE TABLE "projects" (
    "id" TEXT NOT NULL,
    "Projectname" TEXT NOT NULL,
    "description" TEXT,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "D365ProjectId" TEXT,
    "projectType" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "DataAreaId" TEXT,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "projects_Projectname_idx" ON "projects"("Projectname");

-- CreateIndex
CREATE INDEX "projects_status_idx" ON "projects"("status");

-- CreateIndex
CREATE INDEX "projects_D365ProjectId_idx" ON "projects"("D365ProjectId");

-- CreateIndex
CREATE INDEX "projects_DataAreaId_idx" ON "projects"("DataAreaId");
