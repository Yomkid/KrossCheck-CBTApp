/*
  Warnings:

  - Added the required column `updatedAt` to the `FailedPurchase` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "FailedPurchase_resolved_idx";

-- AlterTable
ALTER TABLE "FailedPurchase" ADD COLUMN     "canRetry" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "lastRetryAt" TIMESTAMP(3),
ADD COLUMN     "resolvedAt" TIMESTAMP(3),
ADD COLUMN     "resolvedBy" TEXT,
ADD COLUMN     "retryCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- CreateIndex
CREATE INDEX "FailedPurchase_resolved_canRetry_idx" ON "FailedPurchase"("resolved", "canRetry");
