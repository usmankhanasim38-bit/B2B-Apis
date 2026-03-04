/*
  Warnings:

  - Column names are being renamed to camelCase
  - The `status` column type is being changed from Boolean to String

*/
-- DropIndex (drop old indexes before renaming)
DROP INDEX "projects_D365ProjectId_idx";

-- DropIndex
DROP INDEX "projects_DataAreaId_idx";

-- DropIndex
DROP INDEX "projects_Projectname_idx";

-- Rename columns (preserves data)
ALTER TABLE "projects" RENAME COLUMN "Projectname" TO "projectName";
ALTER TABLE "projects" RENAME COLUMN "D365ProjectId" TO "d365ProjectId";
ALTER TABLE "projects" RENAME COLUMN "DataAreaId" TO "dataAreaId";

-- Change status column type from Boolean to String
-- First, alter column to allow nulls and drop default
ALTER TABLE "projects"
  ALTER COLUMN "status" DROP DEFAULT,
  ALTER COLUMN "status" DROP NOT NULL;

-- Convert boolean to text
ALTER TABLE "projects"
  ALTER COLUMN "status" TYPE TEXT
  USING CASE
    WHEN "status"::boolean = true THEN 'active'
    WHEN "status"::boolean = false THEN 'inactive'
    ELSE NULL
  END;

-- CreateIndex (create new indexes with new column names)
CREATE INDEX "projects_projectName_idx" ON "projects"("projectName");

-- CreateIndex
CREATE INDEX "projects_d365ProjectId_idx" ON "projects"("d365ProjectId");

-- CreateIndex
CREATE INDEX "projects_dataAreaId_idx" ON "projects"("dataAreaId");
