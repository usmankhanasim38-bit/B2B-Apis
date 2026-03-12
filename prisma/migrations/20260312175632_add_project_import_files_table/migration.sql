-- CreateTable
CREATE TABLE "project_import_files" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "fileWithoutComplexKey" TEXT,
    "fileWithComplexKey" TEXT,
    "uploadedBy" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_import_files_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "project_import_files_projectId_idx" ON "project_import_files"("projectId");

-- CreateIndex
CREATE INDEX "project_import_files_status_idx" ON "project_import_files"("status");

-- CreateIndex
CREATE INDEX "project_import_files_createdAt_idx" ON "project_import_files"("createdAt");

-- AddForeignKey
ALTER TABLE "project_import_files" ADD CONSTRAINT "project_import_files_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;
