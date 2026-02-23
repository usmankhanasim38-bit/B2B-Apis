-- CreateTable
CREATE TABLE "project_sync_jobs" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "dataAreaId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_sync_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "project_sync_jobs_jobId_key" ON "project_sync_jobs"("jobId");

-- CreateIndex
CREATE INDEX "project_sync_jobs_jobId_idx" ON "project_sync_jobs"("jobId");

-- CreateIndex
CREATE INDEX "project_sync_jobs_projectId_idx" ON "project_sync_jobs"("projectId");

-- CreateIndex
CREATE INDEX "project_sync_jobs_dataAreaId_idx" ON "project_sync_jobs"("dataAreaId");

-- CreateIndex
CREATE INDEX "project_sync_jobs_status_idx" ON "project_sync_jobs"("status");

-- CreateIndex
CREATE INDEX "project_sync_jobs_createdAt_idx" ON "project_sync_jobs"("createdAt");

-- CreateIndex
CREATE INDEX "project_sync_jobs_projectId_dataAreaId_idx" ON "project_sync_jobs"("projectId", "dataAreaId");
