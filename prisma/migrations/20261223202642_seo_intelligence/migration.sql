-- CreateTable
CREATE TABLE "SeoSnapshot" (
    "id" TEXT NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "compareStart" TIMESTAMP(3),
    "compareEnd" TIMESTAMP(3),
    "pulledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "meta" JSONB NOT NULL,

    CONSTRAINT "SeoSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeoGa4Page" (
    "id" TEXT NOT NULL,
    "snapshotId" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "sessions" INTEGER NOT NULL DEFAULT 0,
    "engagedSessions" INTEGER NOT NULL DEFAULT 0,
    "addToCarts" INTEGER NOT NULL DEFAULT 0,
    "keyEvents" INTEGER NOT NULL DEFAULT 0,
    "engagementRate" DOUBLE PRECISION,

    CONSTRAINT "SeoGa4Page_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeoGa4Event" (
    "id" TEXT NOT NULL,
    "snapshotId" TEXT NOT NULL,
    "eventName" TEXT NOT NULL,
    "eventCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "SeoGa4Event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeoGa4Country" (
    "id" TEXT NOT NULL,
    "snapshotId" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "sessions" INTEGER NOT NULL DEFAULT 0,
    "keyEvents" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "SeoGa4Country_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeoGscPage" (
    "id" TEXT NOT NULL,
    "snapshotId" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "clicks" INTEGER NOT NULL DEFAULT 0,
    "impressions" INTEGER NOT NULL DEFAULT 0,
    "ctr" DOUBLE PRECISION,
    "position" DOUBLE PRECISION,

    CONSTRAINT "SeoGscPage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeoGscQuery" (
    "id" TEXT NOT NULL,
    "snapshotId" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "query" TEXT NOT NULL,
    "clicks" INTEGER NOT NULL DEFAULT 0,
    "impressions" INTEGER NOT NULL DEFAULT 0,
    "ctr" DOUBLE PRECISION,
    "position" DOUBLE PRECISION,
    "brandClass" TEXT,

    CONSTRAINT "SeoGscQuery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeoCompetitor" (
    "id" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "label" TEXT,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SeoCompetitor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeoAiVisibility" (
    "id" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "promptsTotal" INTEGER NOT NULL DEFAULT 0,
    "mentionsCount" INTEGER NOT NULL DEFAULT 0,
    "avgPosition" DOUBLE PRECISION,
    "costUsd" DOUBLE PRECISION,
    "ranAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data" JSONB NOT NULL,

    CONSTRAINT "SeoAiVisibility_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeoAiPrompt" (
    "id" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "aiSearchVolume" INTEGER,
    "isMentioned" BOOLEAN NOT NULL DEFAULT false,
    "citedUrls" JSONB NOT NULL DEFAULT '[]',
    "competitors" JSONB NOT NULL DEFAULT '[]',
    "firstSeen" TIMESTAMP(3),
    "lastSeen" TIMESTAMP(3),
    "responseText" TEXT,
    "costUsd" DOUBLE PRECISION,
    "ranAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data" JSONB NOT NULL,

    CONSTRAINT "SeoAiPrompt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeoPromptResearch" (
    "id" TEXT NOT NULL,
    "seed" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'en',
    "location" TEXT NOT NULL DEFAULT 'India',
    "costUsd" DOUBLE PRECISION,
    "ranAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data" JSONB NOT NULL,

    CONSTRAINT "SeoPromptResearch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeoKeywordRow" (
    "id" TEXT NOT NULL,
    "researchId" TEXT NOT NULL,
    "keyword" TEXT NOT NULL,
    "searchVolume" INTEGER,
    "aiVolume" INTEGER,
    "cpc" DOUBLE PRECISION,
    "competition" DOUBLE PRECISION,
    "intent" TEXT,
    "isSaved" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "SeoKeywordRow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeoBacklinkSnapshot" (
    "id" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "referringDomains" INTEGER NOT NULL DEFAULT 0,
    "backlinksTotal" INTEGER NOT NULL DEFAULT 0,
    "dofollow" INTEGER NOT NULL DEFAULT 0,
    "nofollow" INTEGER NOT NULL DEFAULT 0,
    "rank" INTEGER,
    "spamScore" DOUBLE PRECISION,
    "costUsd" DOUBLE PRECISION,
    "ranAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data" JSONB NOT NULL,

    CONSTRAINT "SeoBacklinkSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeoBacklinkRow" (
    "id" TEXT NOT NULL,
    "snapshotId" TEXT NOT NULL,
    "referringDomain" TEXT NOT NULL,
    "anchor" TEXT,
    "backlinkCount" INTEGER NOT NULL DEFAULT 0,
    "dofollow" BOOLEAN NOT NULL DEFAULT true,
    "domainRank" INTEGER,
    "firstSeen" TIMESTAMP(3),
    "lastSeen" TIMESTAMP(3),
    "isNew" BOOLEAN NOT NULL DEFAULT false,
    "isLost" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "SeoBacklinkRow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeoApiCostLog" (
    "id" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "params" JSONB NOT NULL,
    "costUsd" DOUBLE PRECISION,
    "status" TEXT NOT NULL,
    "message" TEXT,
    "calledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SeoApiCostLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SeoSnapshot_pulledAt_idx" ON "SeoSnapshot"("pulledAt" DESC);

-- CreateIndex
CREATE INDEX "SeoGa4Page_snapshotId_idx" ON "SeoGa4Page"("snapshotId");

-- CreateIndex
CREATE UNIQUE INDEX "SeoGa4Page_snapshotId_path_key" ON "SeoGa4Page"("snapshotId", "path");

-- CreateIndex
CREATE INDEX "SeoGa4Event_snapshotId_idx" ON "SeoGa4Event"("snapshotId");

-- CreateIndex
CREATE UNIQUE INDEX "SeoGa4Event_snapshotId_eventName_key" ON "SeoGa4Event"("snapshotId", "eventName");

-- CreateIndex
CREATE INDEX "SeoGa4Country_snapshotId_idx" ON "SeoGa4Country"("snapshotId");

-- CreateIndex
CREATE UNIQUE INDEX "SeoGa4Country_snapshotId_country_key" ON "SeoGa4Country"("snapshotId", "country");

-- CreateIndex
CREATE INDEX "SeoGscPage_snapshotId_idx" ON "SeoGscPage"("snapshotId");

-- CreateIndex
CREATE UNIQUE INDEX "SeoGscPage_snapshotId_path_key" ON "SeoGscPage"("snapshotId", "path");

-- CreateIndex
CREATE INDEX "SeoGscQuery_snapshotId_idx" ON "SeoGscQuery"("snapshotId");

-- CreateIndex
CREATE UNIQUE INDEX "SeoGscQuery_snapshotId_path_query_key" ON "SeoGscQuery"("snapshotId", "path", "query");

-- CreateIndex
CREATE UNIQUE INDEX "SeoCompetitor_domain_key" ON "SeoCompetitor"("domain");

-- CreateIndex
CREATE INDEX "SeoAiVisibility_domain_idx" ON "SeoAiVisibility"("domain");

-- CreateIndex
CREATE INDEX "SeoAiVisibility_ranAt_idx" ON "SeoAiVisibility"("ranAt" DESC);

-- CreateIndex
CREATE INDEX "SeoAiPrompt_domain_idx" ON "SeoAiPrompt"("domain");

-- CreateIndex
CREATE INDEX "SeoAiPrompt_platform_idx" ON "SeoAiPrompt"("platform");

-- CreateIndex
CREATE INDEX "SeoAiPrompt_ranAt_idx" ON "SeoAiPrompt"("ranAt" DESC);

-- CreateIndex
CREATE INDEX "SeoPromptResearch_ranAt_idx" ON "SeoPromptResearch"("ranAt" DESC);

-- CreateIndex
CREATE INDEX "SeoKeywordRow_researchId_idx" ON "SeoKeywordRow"("researchId");

-- CreateIndex
CREATE INDEX "SeoBacklinkSnapshot_domain_idx" ON "SeoBacklinkSnapshot"("domain");

-- CreateIndex
CREATE INDEX "SeoBacklinkSnapshot_ranAt_idx" ON "SeoBacklinkSnapshot"("ranAt" DESC);

-- CreateIndex
CREATE INDEX "SeoBacklinkRow_snapshotId_idx" ON "SeoBacklinkRow"("snapshotId");

-- CreateIndex
CREATE INDEX "SeoApiCostLog_calledAt_idx" ON "SeoApiCostLog"("calledAt" DESC);

-- CreateIndex
CREATE INDEX "SeoApiCostLog_endpoint_idx" ON "SeoApiCostLog"("endpoint");

-- AddForeignKey
ALTER TABLE "SeoGa4Page" ADD CONSTRAINT "SeoGa4Page_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "SeoSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeoGa4Event" ADD CONSTRAINT "SeoGa4Event_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "SeoSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeoGa4Country" ADD CONSTRAINT "SeoGa4Country_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "SeoSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeoGscPage" ADD CONSTRAINT "SeoGscPage_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "SeoSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeoGscQuery" ADD CONSTRAINT "SeoGscQuery_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "SeoSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeoKeywordRow" ADD CONSTRAINT "SeoKeywordRow_researchId_fkey" FOREIGN KEY ("researchId") REFERENCES "SeoPromptResearch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeoBacklinkRow" ADD CONSTRAINT "SeoBacklinkRow_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "SeoBacklinkSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;
