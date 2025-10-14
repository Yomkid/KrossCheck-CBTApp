-- DropIndex
DROP INDEX "Sector_code_key";

-- DropIndex
DROP INDEX "Sector_name_key";

-- AlterTable
ALTER TABLE "Sector" ADD COLUMN     "orgId" TEXT;

-- AddForeignKey
ALTER TABLE "Sector" ADD CONSTRAINT "Sector_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;
