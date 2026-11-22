-- AlterTable
ALTER TABLE "Upload" ADD COLUMN     "storageProvider" TEXT NOT NULL DEFAULT 'local';

-- CreateIndex
CREATE INDEX "Upload_storageProvider_idx" ON "Upload"("storageProvider");

