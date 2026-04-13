/*
  Warnings:

  - The `body` column on the `Content` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterTable
ALTER TABLE "Content" ADD COLUMN     "description" TEXT,
ADD COLUMN     "featuredImage" TEXT,
DROP COLUMN "body",
ADD COLUMN     "body" JSONB;

-- AlterTable
ALTER TABLE "ContentVersion" ADD COLUMN     "changes" TEXT;
