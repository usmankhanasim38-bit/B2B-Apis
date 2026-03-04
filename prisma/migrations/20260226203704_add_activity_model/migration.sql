-- CreateTable
CREATE TABLE "activities" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "taskId" TEXT,
    "taskElementId" TEXT NOT NULL,
    "parentTaskId" TEXT,
    "outlineLevel" INTEGER,
    "displaySequence" INTEGER,
    "name" TEXT NOT NULL,
    "status" TEXT,
    "timeType" TEXT,
    "refRecId" BIGINT,
    "unit" TEXT,
    "quantity" DOUBLE PRECISION,
    "BOQunitRate" DOUBLE PRECISION,
    "BOQamount" DOUBLE PRECISION,
    "BOQbudgetamount" DOUBLE PRECISION,
    "parentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "activities_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "activities_taskElementId_key" ON "activities"("taskElementId");

-- CreateIndex
CREATE INDEX "activities_projectId_idx" ON "activities"("projectId");

-- CreateIndex
CREATE INDEX "activities_taskElementId_idx" ON "activities"("taskElementId");

-- CreateIndex
CREATE INDEX "activities_parentTaskId_idx" ON "activities"("parentTaskId");

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "activities"("id") ON DELETE SET NULL ON UPDATE CASCADE;
