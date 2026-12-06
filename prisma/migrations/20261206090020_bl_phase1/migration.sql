-- CreateTable
CREATE TABLE "BLCampaign" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "keyword" TEXT NOT NULL,
    "goal" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "template" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BLCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BLProspect" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "title" TEXT,
    "description" TEXT,
    "contactEmail" TEXT,
    "contactName" TEXT,
    "siteContent" TEXT,
    "status" TEXT NOT NULL DEFAULT 'discovered',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BLProspect_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BLEmail" (
    "id" TEXT NOT NULL,
    "prospectId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'outreach',
    "sentAt" TIMESTAMP(3),
    "openedAt" TIMESTAMP(3),
    "resendId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BLEmail_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BLCampaign_status_idx" ON "BLCampaign"("status");

-- CreateIndex
CREATE INDEX "BLCampaign_createdAt_idx" ON "BLCampaign"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "BLProspect_campaignId_idx" ON "BLProspect"("campaignId");

-- CreateIndex
CREATE INDEX "BLProspect_status_idx" ON "BLProspect"("status");

-- CreateIndex
CREATE INDEX "BLEmail_prospectId_idx" ON "BLEmail"("prospectId");

-- CreateIndex
CREATE INDEX "BLEmail_sentAt_idx" ON "BLEmail"("sentAt");

-- AddForeignKey
ALTER TABLE "BLProspect" ADD CONSTRAINT "BLProspect_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "BLCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BLEmail" ADD CONSTRAINT "BLEmail_prospectId_fkey" FOREIGN KEY ("prospectId") REFERENCES "BLProspect"("id") ON DELETE CASCADE ON UPDATE CASCADE;
