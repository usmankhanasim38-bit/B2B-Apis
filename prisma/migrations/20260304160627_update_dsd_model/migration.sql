
ALTER TABLE "dsd_assets" DROP CONSTRAINT "dsd_assets_dsdId_fkey";

-- DropForeignKey
ALTER TABLE "dsd_employees" DROP CONSTRAINT "dsd_employees_dsdId_fkey";

-- AlterTable
ALTER TABLE "dsd" DROP COLUMN "approvalStatus",
DROP COLUMN "location",
ALTER COLUMN "dsdStatus" SET NOT NULL,
ALTER COLUMN "dsdStatus" SET DEFAULT 'IN_PROGRESS';
