-- CreateTable
CREATE TABLE "RepairGallery" (
    "id" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isMockData" BOOLEAN NOT NULL DEFAULT false,
    "data" JSONB NOT NULL,

    CONSTRAINT "RepairGallery_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RepairGallery_brand_idx" ON "RepairGallery"("brand");

-- CreateIndex
CREATE INDEX "RepairGallery_isMockData_idx" ON "RepairGallery"("isMockData");
