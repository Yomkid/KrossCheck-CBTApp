/*
  Warnings:

  - You are about to drop the column `image` on the `Sector` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Sector" DROP COLUMN "image",
ADD COLUMN     "imageId" TEXT;

-- AddForeignKey
ALTER TABLE "Sector" ADD CONSTRAINT "Sector_imageId_fkey" FOREIGN KEY ("imageId") REFERENCES "Upload"("id") ON DELETE SET NULL ON UPDATE CASCADE;
