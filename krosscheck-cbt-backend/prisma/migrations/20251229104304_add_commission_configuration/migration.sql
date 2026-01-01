-- AlterTable
ALTER TABLE "AgentProfile" ADD COLUMN     "customCommissionRate" DECIMAL(65,30);

-- AlterTable
ALTER TABLE "ServiceProduct" ADD COLUMN     "defaultAgentCommissionRate" DECIMAL(65,30) NOT NULL DEFAULT 33,
ADD COLUMN     "defaultCommissionType" "CommissionType" NOT NULL DEFAULT 'PERCENTAGE',
ADD COLUMN     "defaultCommissionValue" DECIMAL(65,30) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "ServiceVariation" ADD COLUMN     "agentCommissionRate" DECIMAL(65,30) NOT NULL DEFAULT 33,
ADD COLUMN     "commissionType" "CommissionType" NOT NULL DEFAULT 'PERCENTAGE',
ADD COLUMN     "commissionValue" DECIMAL(65,30) NOT NULL DEFAULT 0;
