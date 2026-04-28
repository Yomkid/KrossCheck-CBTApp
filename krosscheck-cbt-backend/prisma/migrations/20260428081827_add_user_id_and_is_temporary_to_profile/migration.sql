-- AlterTable
ALTER TABLE "AcademicProfile" ADD COLUMN     "isTemporary" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "userId" TEXT;

-- CreateIndex
CREATE INDEX "AcademicProfile_userId_idx" ON "AcademicProfile"("userId");

-- CreateIndex
CREATE INDEX "CrosscheckRequest_profileId_idx" ON "CrosscheckRequest"("profileId");
