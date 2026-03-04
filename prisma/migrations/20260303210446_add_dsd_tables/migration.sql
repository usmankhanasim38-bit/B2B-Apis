-- CreateTable
CREATE TABLE "dsd" (
    "id" TEXT NOT NULL,
    "location" TEXT,
    "startTime" TIMESTAMP(3),
    "endTime" TIMESTAMP(3),
    "workingHours" DOUBLE PRECISION,
    "completedQuantity" DOUBLE PRECISION,
    "unit" TEXT,
    "dsdStatus" TEXT,
    "submittedById" TEXT,
    "submittedAt" TIMESTAMP(3),
    "laborCost" DOUBLE PRECISION,
    "assetsCost" DOUBLE PRECISION,
    "totalCost" DOUBLE PRECISION,
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "approverNotes" TEXT,
    "approvalStatus" TEXT,
    "photobeforeUrls" TEXT,
    "photoafterUrls" TEXT,
    "activityId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dsd_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dsd_employees" (
    "id" TEXT NOT NULL,
    "dsdId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "employeeName" TEXT,
    "role" TEXT,
    "hoursWorked" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dsd_employees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dsd_assets" (
    "id" TEXT NOT NULL,
    "dsdId" TEXT NOT NULL,
    "assetId" TEXT,
    "assetCode" TEXT,
    "assetName" TEXT,
    "hoursUsed" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dsd_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activityCumulativeProgress" (
    "id" TEXT NOT NULL,
    "activityId" TEXT NOT NULL,
    "oldProgress" DOUBLE PRECISION,
    "newProgress" DOUBLE PRECISION,
    "reason" TEXT,
    "photoUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "activityCumulativeProgress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "dsd_id_idx" ON "dsd"("id");

-- CreateIndex
CREATE INDEX "dsd_employees_dsdId_idx" ON "dsd_employees"("dsdId");

-- CreateIndex
CREATE INDEX "dsd_employees_employeeId_idx" ON "dsd_employees"("employeeId");

-- CreateIndex
CREATE INDEX "dsd_assets_dsdId_idx" ON "dsd_assets"("dsdId");

-- AddForeignKey
ALTER TABLE "dsd_employees" ADD CONSTRAINT "dsd_employees_dsdId_fkey" FOREIGN KEY ("dsdId") REFERENCES "dsd"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dsd_assets" ADD CONSTRAINT "dsd_assets_dsdId_fkey" FOREIGN KEY ("dsdId") REFERENCES "dsd"("id") ON DELETE CASCADE ON UPDATE CASCADE;
