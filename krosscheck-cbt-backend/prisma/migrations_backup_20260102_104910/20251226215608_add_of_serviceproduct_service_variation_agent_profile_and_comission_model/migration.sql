/*
  Warnings:

  - You are about to drop the column `isActive` on the `AgentProfile` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[userId,orgId]` on the table `AgentProfile` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[reference]` on the table `ServiceTransaction` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `orgId` to the `AgentProfile` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `AgentProfile` table without a default value. This is not possible if the table is not empty.
  - Added the required column `paymentMethod` to the `ServiceTransaction` table without a default value. This is not possible if the table is not empty.
  - Added the required column `quantity` to the `ServiceTransaction` table without a default value. This is not possible if the table is not empty.
  - Added the required column `reference` to the `ServiceTransaction` table without a default value. This is not possible if the table is not empty.
  - Added the required column `status` to the `ServiceTransaction` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `ServiceTransaction` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "AgentType" AS ENUM ('INDIVIDUAL', 'BUSINESS');

-- CreateEnum
CREATE TYPE "KycLevel" AS ENUM ('BASIC', 'INTERMEDIATE', 'FULL');

-- CreateEnum
CREATE TYPE "KycStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "AgentStatus" AS ENUM ('PENDING', 'APPROVED', 'SUSPENDED', 'REVOKED');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('WALLET', 'CARD');

-- CreateEnum
CREATE TYPE "ServiceStatus" AS ENUM ('INITIATED', 'PAID', 'VENDED', 'FAILED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "AggregatorType" AS ENUM ('VTPASS', 'XYZ');

-- DropForeignKey
ALTER TABLE "ServiceTransaction" DROP CONSTRAINT "ServiceTransaction_userId_fkey";

-- AlterTable
ALTER TABLE "AgentProfile" DROP COLUMN "isActive",
ADD COLUMN     "accountName" TEXT,
ADD COLUMN     "accountNumber" TEXT,
ADD COLUMN     "agentType" "AgentType" NOT NULL DEFAULT 'INDIVIDUAL',
ADD COLUMN     "bankCode" TEXT,
ADD COLUMN     "bankName" TEXT,
ADD COLUMN     "businessName" TEXT,
ADD COLUMN     "kycLevel" "KycLevel" NOT NULL DEFAULT 'BASIC',
ADD COLUMN     "kycStatus" "KycStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "orgId" TEXT NOT NULL,
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "status" "AgentStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "ServiceTransaction" ADD COLUMN     "paymentMethod" "PaymentMethod" NOT NULL,
ADD COLUMN     "quantity" INTEGER NOT NULL,
ADD COLUMN     "reference" TEXT NOT NULL,
ADD COLUMN     "status" "ServiceStatus" NOT NULL,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL,
ALTER COLUMN "userId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "ServiceProduct" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "activeAggregator" "AggregatorType" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServiceProduct_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServiceVariation" (
    "id" TEXT NOT NULL,
    "serviceProductId" TEXT NOT NULL,
    "variationCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "aggregatorPrice" DECIMAL(65,30) NOT NULL,
    "sellingPrice" DECIMAL(65,30) NOT NULL,
    "fixedPrice" BOOLEAN NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "ServiceVariation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ServiceProduct_code_key" ON "ServiceProduct"("code");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceVariation_serviceProductId_variationCode_key" ON "ServiceVariation"("serviceProductId", "variationCode");

-- CreateIndex
CREATE INDEX "AgentProfile_status_idx" ON "AgentProfile"("status");

-- CreateIndex
CREATE INDEX "AgentProfile_kycStatus_idx" ON "AgentProfile"("kycStatus");

-- CreateIndex
CREATE UNIQUE INDEX "AgentProfile_userId_orgId_key" ON "AgentProfile"("userId", "orgId");

-- CreateIndex
CREATE UNIQUE INDEX "ServiceTransaction_reference_key" ON "ServiceTransaction"("reference");

-- AddForeignKey
ALTER TABLE "AgentProfile" ADD CONSTRAINT "AgentProfile_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceTransaction" ADD CONSTRAINT "ServiceTransaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceVariation" ADD CONSTRAINT "ServiceVariation_serviceProductId_fkey" FOREIGN KEY ("serviceProductId") REFERENCES "ServiceProduct"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
