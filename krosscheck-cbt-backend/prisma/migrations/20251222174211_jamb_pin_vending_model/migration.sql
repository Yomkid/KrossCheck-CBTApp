-- CreateEnum
CREATE TYPE "TransactionStatus" AS ENUM ('PENDING', 'PAID', 'VENDED', 'FAILED');

-- CreateTable
CREATE TABLE "JambTransaction" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "profileCode" TEXT NOT NULL,
    "variationCode" TEXT NOT NULL,
    "amountVtpass" INTEGER NOT NULL,
    "serviceFee" INTEGER NOT NULL,
    "gatewayFee" INTEGER NOT NULL,
    "totalAmount" INTEGER NOT NULL,
    "paymentReference" TEXT NOT NULL,
    "vtpassRequestId" TEXT NOT NULL,
    "vtpassReference" TEXT,
    "status" "TransactionStatus" NOT NULL DEFAULT 'PENDING',
    "pin" TEXT,
    "serial" TEXT,
    "rawVtpassResponse" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JambTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JambPricingConfig" (
    "id" TEXT NOT NULL,
    "serviceFee" INTEGER NOT NULL,
    "gatewayFee" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JambPricingConfig_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "JambTransaction" ADD CONSTRAINT "JambTransaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
