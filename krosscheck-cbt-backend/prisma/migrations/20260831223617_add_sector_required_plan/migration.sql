-- AlterTable
ALTER TABLE "Sector" ADD COLUMN     "planId" TEXT,
ADD COLUMN     "requiredPlanId" TEXT;

-- AddForeignKey
ALTER TABLE "Sector" ADD CONSTRAINT "Sector_requiredPlanId_fkey" FOREIGN KEY ("requiredPlanId") REFERENCES "Plan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sector" ADD CONSTRAINT "Sector_planId_fkey" FOREIGN KEY ("planId") REFERENCES "Plan"("id") ON DELETE SET NULL ON UPDATE CASCADE;
