-- AlterTable
ALTER TABLE "GBPAgentSettings" ADD COLUMN     "agentEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "aiProvider" TEXT NOT NULL DEFAULT 'gemini';
