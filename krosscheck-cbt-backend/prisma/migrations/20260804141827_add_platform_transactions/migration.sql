-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "TransactionCategory" ADD VALUE 'SERVICE_PAYMENT';
ALTER TYPE "TransactionCategory" ADD VALUE 'PLATFORM_FEE';

-- CreateTable
CREATE TABLE "PlatformTransaction" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "orderId" TEXT,
    "paymentId" TEXT,
    "amount" DECIMAL(65,30) NOT NULL,
    "platformFee" DECIMAL(65,30),
    "creatorShare" DECIMAL(65,30),
    "status" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlatformTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PlatformTransaction_orderId_idx" ON "PlatformTransaction"("orderId");

-- CreateIndex
CREATE INDEX "PlatformTransaction_paymentId_idx" ON "PlatformTransaction"("paymentId");

-- CreateIndex
CREATE INDEX "PlatformTransaction_status_idx" ON "PlatformTransaction"("status");

-- CreateIndex
CREATE INDEX "PlatformTransaction_createdAt_idx" ON "PlatformTransaction"("createdAt");
