-- CreateTable
CREATE TABLE "SeoSettings" (
    "id" TEXT NOT NULL,
    "reportStart" TEXT NOT NULL,
    "reportEnd" TEXT NOT NULL,
    "compareStart" TEXT NOT NULL,
    "compareEnd" TEXT NOT NULL,
    "brandTerms" TEXT NOT NULL DEFAULT '',
    "leadEvents" TEXT NOT NULL DEFAULT '',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SeoSettings_pkey" PRIMARY KEY ("id")
);
