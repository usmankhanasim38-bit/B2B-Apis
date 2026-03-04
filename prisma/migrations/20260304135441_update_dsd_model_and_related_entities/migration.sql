/*
  Warnings:

  - You are about to drop the column `assetsCost` on the `dsd` table. All the data in the column will be lost.
  - You are about to drop the column `laborCost` on the `dsd` table. All the data in the column will be lost.
  - You are about to drop the column `photoafterUrls` on the `dsd` table. All the data in the column will be lost.
  - You are about to drop the column `photobeforeUrls` on the `dsd` table. All the data in the column will be lost.
  - You are about to drop the column `totalCost` on the `dsd` table. All the data in the column will be lost.
  - You are about to drop the column `unit` on the `dsd` table. All the data in the column will be lost.
  - You are about to drop the column `workingHours` on the `dsd` table. All the data in the column will be lost.
  - You are about to drop the column `assetCode` on the `dsd_assets` table. All the data in the column will be lost.
  - You are about to drop the column `assetName` on the `dsd_assets` table. All the data in the column will be lost.
  - You are about to drop the column `employeeName` on the `dsd_employees` table. All the data in the column will be lost.
  - You are about to drop the column `role` on the `dsd_employees` table. All the data in the column will be lost.
  - You are about to drop the `activityCumulativeProgress` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterTable
ALTER TABLE "dsd" DROP COLUMN "assetsCost",
DROP COLUMN "laborCost",
DROP COLUMN "photoafterUrls",
DROP COLUMN "photobeforeUrls",
DROP COLUMN "totalCost",
DROP COLUMN "unit",
DROP COLUMN "workingHours",
ADD COLUMN     "photoafterUrl" TEXT,
ADD COLUMN     "photobeforeUrl" TEXT;

-- AlterTable
ALTER TABLE "dsd_assets" DROP COLUMN "assetCode",
DROP COLUMN "assetName";

-- AlterTable
ALTER TABLE "dsd_employees" DROP COLUMN "employeeName",
DROP COLUMN "role";

-- DropTable
DROP TABLE "activityCumulativeProgress";

-- CreateTable
CREATE TABLE "activityProgress" (
    "id" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "workDoneQuantity" TEXT,
    "comment" TEXT,
    "photoUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "activityProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "employees" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "employees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assets" (
    "id" TEXT NOT NULL,
    "assetId" TEXT NOT NULL,
    "assetCode" TEXT,
    "assetName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "assets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "employees_employeeId_key" ON "employees"("employeeId");

-- CreateIndex
CREATE INDEX "employees_employeeId_idx" ON "employees"("employeeId");

-- CreateIndex
CREATE UNIQUE INDEX "assets_assetId_key" ON "assets"("assetId");

-- CreateIndex
CREATE INDEX "assets_assetId_idx" ON "assets"("assetId");
