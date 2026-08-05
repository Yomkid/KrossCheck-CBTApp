-- CreateTable
CREATE TABLE "PendingAdminCredit" (
    "id" TEXT NOT NULL,
    "amount" DECIMAL(65,30) NOT NULL,
    "reference" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "narration" TEXT,
    "meta" JSONB,
    "sourceUserId" TEXT,
    "sourceOrderId" TEXT,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "lastRetryAt" TIMESTAMP(3),
    "resolvedAt" TIMESTAMP(3),
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PendingAdminCredit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PendingAdminCredit_reference_key" ON "PendingAdminCredit"("reference");

-- CreateIndex
CREATE INDEX "PendingAdminCredit_status_idx" ON "PendingAdminCredit"("status");

-- CreateIndex
CREATE INDEX "PendingAdminCredit_reference_idx" ON "PendingAdminCredit"("reference");
