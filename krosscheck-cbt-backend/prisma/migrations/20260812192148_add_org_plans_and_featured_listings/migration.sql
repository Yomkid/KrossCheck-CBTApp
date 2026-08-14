-- AlterTable
ALTER TABLE "HubSettings" ADD COLUMN     "featuredListingPricePerDay" DECIMAL(65,30) NOT NULL DEFAULT 500,
ADD COLUMN     "maxFeaturedDurationDays" INTEGER NOT NULL DEFAULT 14;

-- CreateTable
CREATE TABLE "HubFeaturedPlacement" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "amountPaid" DECIMAL(65,30) NOT NULL,
    "source" TEXT NOT NULL,
    "paymentReference" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HubFeaturedPlacement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "HubFeaturedPlacement_paymentReference_key" ON "HubFeaturedPlacement"("paymentReference");

-- CreateIndex
CREATE INDEX "HubFeaturedPlacement_projectId_idx" ON "HubFeaturedPlacement"("projectId");

-- CreateIndex
CREATE INDEX "HubFeaturedPlacement_creatorId_idx" ON "HubFeaturedPlacement"("creatorId");

-- CreateIndex
CREATE INDEX "HubFeaturedPlacement_expiresAt_idx" ON "HubFeaturedPlacement"("expiresAt");

-- AddForeignKey
ALTER TABLE "HubFeaturedPlacement" ADD CONSTRAINT "HubFeaturedPlacement_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "HubProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;
