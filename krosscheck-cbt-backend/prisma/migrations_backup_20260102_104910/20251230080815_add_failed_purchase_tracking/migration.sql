-- CreateTable
CREATE TABLE "FailedPurchase" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "userId" TEXT,
    "service" TEXT NOT NULL,
    "variationCode" TEXT NOT NULL,
    "amount" DECIMAL(65,30) NOT NULL,
    "error" TEXT NOT NULL,
    "metadata" JSONB NOT NULL,
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FailedPurchase_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "FailedPurchase_reference_key" ON "FailedPurchase"("reference");

-- CreateIndex
CREATE INDEX "FailedPurchase_reference_idx" ON "FailedPurchase"("reference");

-- CreateIndex
CREATE INDEX "FailedPurchase_resolved_idx" ON "FailedPurchase"("resolved");
