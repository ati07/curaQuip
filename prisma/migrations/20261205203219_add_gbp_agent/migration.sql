-- CreateTable
CREATE TABLE "GBPConnection" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "accountId" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "locationName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GBPConnection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GBPAgentSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "reviewsEnabled" BOOLEAN NOT NULL DEFAULT true,
    "postsEnabled" BOOLEAN NOT NULL DEFAULT false,
    "photosEnabled" BOOLEAN NOT NULL DEFAULT false,
    "replyTone" TEXT NOT NULL DEFAULT 'professional',
    "postTopics" JSONB NOT NULL DEFAULT '[]',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GBPAgentSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GBPReviewLog" (
    "id" TEXT NOT NULL,
    "reviewId" TEXT NOT NULL,
    "authorName" TEXT NOT NULL,
    "starRating" INTEGER NOT NULL,
    "reviewText" TEXT,
    "aiReply" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'sent',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GBPReviewLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GBPPostLog" (
    "id" TEXT NOT NULL,
    "googlePostId" TEXT,
    "content" TEXT NOT NULL,
    "photoUrl" TEXT,
    "status" TEXT NOT NULL DEFAULT 'sent',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GBPPostLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GBPPhoto" (
    "id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "caption" TEXT,
    "usedAt" TIMESTAMP(3),
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GBPPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GBPReviewLog_reviewId_key" ON "GBPReviewLog"("reviewId");

-- CreateIndex
CREATE INDEX "GBPReviewLog_createdAt_idx" ON "GBPReviewLog"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "GBPPostLog_createdAt_idx" ON "GBPPostLog"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "GBPPhoto_usedAt_idx" ON "GBPPhoto"("usedAt");
