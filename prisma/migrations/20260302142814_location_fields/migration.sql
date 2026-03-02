-- AlterTable
ALTER TABLE "projects" ADD COLUMN     "customerAccount" TEXT,
ADD COLUMN     "location" TEXT,
ADD COLUMN     "locationCity" TEXT,
ADD COLUMN     "locationFullAddress" TEXT;

-- CreateIndex
CREATE INDEX "projects_location_idx" ON "projects"("location");

-- CreateIndex
CREATE INDEX "projects_customerAccount_idx" ON "projects"("customerAccount");
