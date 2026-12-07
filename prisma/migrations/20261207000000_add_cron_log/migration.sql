-- CreateTable (IF NOT EXISTS: table was pre-created via prisma db push)
CREATE TABLE IF NOT EXISTS "CronLog" (
    "id" TEXT NOT NULL,
    "task" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CronLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "CronLog_createdAt_idx" ON "CronLog"("createdAt" DESC);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "CronLog_task_idx" ON "CronLog"("task");
