/*
  Warnings:

  - You are about to drop the column `mimeType` on the `Upload` table. All the data in the column will be lost.
  - You are about to drop the column `uploadedBy` on the `Upload` table. All the data in the column will be lost.
  - Added the required column `createdBy` to the `Upload` table without a default value. This is not possible if the table is not empty.
  - Added the required column `mimetype` to the `Upload` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "Upload" DROP CONSTRAINT "Upload_uploadedBy_fkey";

-- AlterTable
ALTER TABLE "Upload" DROP COLUMN "mimeType",
DROP COLUMN "uploadedBy",
ADD COLUMN     "createdBy" TEXT NOT NULL,
ADD COLUMN     "mimetype" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "Upload_orgId_idx" ON "Upload"("orgId");

-- CreateIndex
CREATE INDEX "Upload_createdBy_idx" ON "Upload"("createdBy");

-- AddForeignKey
ALTER TABLE "Upload" ADD CONSTRAINT "Upload_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
