-- CreateTable
CREATE TABLE "DealerCampaign" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "productCategory" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "language" TEXT NOT NULL DEFAULT 'english',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DealerCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DealerProspect" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "businessName" TEXT NOT NULL,
    "city" TEXT,
    "domain" TEXT,
    "website" TEXT,
    "phone" TEXT,
    "address" TEXT,
    "whatsappLink" TEXT,
    "contactEmail" TEXT,
    "contactName" TEXT,
    "notes" TEXT,
    "source" TEXT NOT NULL DEFAULT 'search',
    "status" TEXT NOT NULL DEFAULT 'discovered',
    "isPartner" BOOLEAN NOT NULL DEFAULT false,
    "partnerSince" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DealerProspect_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DealerEmail" (
    "id" TEXT NOT NULL,
    "prospectId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'outreach',
    "sentAt" TIMESTAMP(3),
    "openedAt" TIMESTAMP(3),
    "resendId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DealerEmail_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DealerReferral" (
    "id" TEXT NOT NULL,
    "dealerId" TEXT NOT NULL,
    "customerName" TEXT NOT NULL,
    "phone" TEXT,
    "product" TEXT NOT NULL,
    "jobType" TEXT NOT NULL DEFAULT 'repair',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "jobValue" DOUBLE PRECISION,
    "dealerEarning" DOUBLE PRECISION,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DealerReferral_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DealerCampaign_status_idx" ON "DealerCampaign"("status");

-- CreateIndex
CREATE INDEX "DealerCampaign_city_idx" ON "DealerCampaign"("city");

-- CreateIndex
CREATE INDEX "DealerProspect_campaignId_idx" ON "DealerProspect"("campaignId");

-- CreateIndex
CREATE INDEX "DealerProspect_status_idx" ON "DealerProspect"("status");

-- CreateIndex
CREATE INDEX "DealerProspect_isPartner_idx" ON "DealerProspect"("isPartner");

-- CreateIndex
CREATE INDEX "DealerEmail_prospectId_idx" ON "DealerEmail"("prospectId");

-- CreateIndex
CREATE INDEX "DealerEmail_sentAt_idx" ON "DealerEmail"("sentAt");

-- CreateIndex
CREATE INDEX "DealerReferral_dealerId_idx" ON "DealerReferral"("dealerId");

-- CreateIndex
CREATE INDEX "DealerReferral_status_idx" ON "DealerReferral"("status");

-- AddForeignKey
ALTER TABLE "DealerProspect" ADD CONSTRAINT "DealerProspect_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "DealerCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DealerEmail" ADD CONSTRAINT "DealerEmail_prospectId_fkey" FOREIGN KEY ("prospectId") REFERENCES "DealerProspect"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DealerReferral" ADD CONSTRAINT "DealerReferral_dealerId_fkey" FOREIGN KEY ("dealerId") REFERENCES "DealerProspect"("id") ON DELETE CASCADE ON UPDATE CASCADE;
