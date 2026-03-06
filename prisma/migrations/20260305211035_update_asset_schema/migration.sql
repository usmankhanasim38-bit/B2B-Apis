
-- DropIndex
DROP INDEX "assets_assetId_key";

-- AlterTable
ALTER TABLE "assets" DROP COLUMN "assetCode",
DROP COLUMN "assetName",
ADD COLUMN     "LeaseNumber" TEXT,
ADD COLUMN     "assetSubTypeId" TEXT,
ADD COLUMN     "currencyCode" TEXT,
ADD COLUMN     "custAccount" TEXT NOT NULL,
ADD COLUMN     "custProjId" TEXT NOT NULL,
ADD COLUMN     "endDate" TIMESTAMP(3),
ADD COLUMN     "fuel" TEXT,
ADD COLUMN     "leaseRate" DOUBLE PRECISION,
ADD COLUMN     "leaseType" TEXT,
ADD COLUMN     "startDate" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "assets_custProjId_idx" ON "assets"("custProjId");
