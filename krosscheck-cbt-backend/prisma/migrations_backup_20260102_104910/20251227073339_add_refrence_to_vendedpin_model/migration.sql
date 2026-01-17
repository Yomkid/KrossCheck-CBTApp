/*
  Warnings:

  - You are about to drop the column `meta` on the `VendedPin` table. All the data in the column will be lost.
  - You are about to drop the column `serial` on the `VendedPin` table. All the data in the column will be lost.
  - You are about to drop the column `service` on the `VendedPin` table. All the data in the column will be lost.
  - Added the required column `aggregator` to the `VendedPin` table without a default value. This is not possible if the table is not empty.
  - Added the required column `costPrice` to the `VendedPin` table without a default value. This is not possible if the table is not empty.
  - Added the required column `sellingPrice` to the `VendedPin` table without a default value. This is not possible if the table is not empty.
  - Added the required column `serviceProductId` to the `VendedPin` table without a default value. This is not possible if the table is not empty.
  - Added the required column `serviceVariationId` to the `VendedPin` table without a default value. This is not possible if the table is not empty.
  - Changed the type of `status` on the `VendedPin` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- DropForeignKey
ALTER TABLE "VendedPin" DROP CONSTRAINT "VendedPin_userId_fkey";

-- DropIndex
DROP INDEX "VendedPin_userId_idx";

-- AlterTable
ALTER TABLE "VendedPin" DROP COLUMN "meta",
DROP COLUMN "serial",
DROP COLUMN "service",
ADD COLUMN     "agentId" TEXT,
ADD COLUMN     "aggregator" "AggregatorType" NOT NULL,
ADD COLUMN     "aggregatorReference" TEXT,
ADD COLUMN     "costPrice" DECIMAL(65,30) NOT NULL,
ADD COLUMN     "sellingPrice" DECIMAL(65,30) NOT NULL,
ADD COLUMN     "serialNumber" TEXT,
ADD COLUMN     "serviceProductId" TEXT NOT NULL,
ADD COLUMN     "serviceVariationId" TEXT NOT NULL,
ALTER COLUMN "userId" DROP NOT NULL,
DROP COLUMN "status",
ADD COLUMN     "status" "TransactionStatus" NOT NULL;

-- CreateIndex
CREATE INDEX "VendedPin_serviceProductId_idx" ON "VendedPin"("serviceProductId");

-- CreateIndex
CREATE INDEX "VendedPin_serviceVariationId_idx" ON "VendedPin"("serviceVariationId");

-- AddForeignKey
ALTER TABLE "VendedPin" ADD CONSTRAINT "VendedPin_serviceProductId_fkey" FOREIGN KEY ("serviceProductId") REFERENCES "ServiceProduct"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VendedPin" ADD CONSTRAINT "VendedPin_serviceVariationId_fkey" FOREIGN KEY ("serviceVariationId") REFERENCES "ServiceVariation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VendedPin" ADD CONSTRAINT "VendedPin_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
