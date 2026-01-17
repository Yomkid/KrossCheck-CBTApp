-- AlterTable
ALTER TABLE "JambTransaction" ALTER COLUMN "paymentReference" DROP NOT NULL,
ALTER COLUMN "vtpassRequestId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "JambTransaction_paymentReference_idx" ON "JambTransaction"("paymentReference");

-- CreateIndex
CREATE INDEX "JambTransaction_vtpassRequestId_idx" ON "JambTransaction"("vtpassRequestId");
