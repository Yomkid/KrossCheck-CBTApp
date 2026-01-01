-- CreateIndex
CREATE INDEX "VendedPin_reference_idx" ON "VendedPin"("reference");

-- CreateIndex
CREATE INDEX "VendedPin_userId_idx" ON "VendedPin"("userId");

-- CreateIndex
CREATE INDEX "VendedPin_agentId_idx" ON "VendedPin"("agentId");

-- AddForeignKey
ALTER TABLE "VendedPin" ADD CONSTRAINT "VendedPin_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "AgentProfile"("userId") ON DELETE SET NULL ON UPDATE CASCADE;
