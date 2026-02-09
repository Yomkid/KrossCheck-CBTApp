-- AlterTable
ALTER TABLE "Certificate" ADD COLUMN     "certificatePrice" DECIMAL(65,30) DEFAULT 0;

-- AlterTable
ALTER TABLE "Lesson" ADD COLUMN     "passingScore" INTEGER,
ADD COLUMN     "requiredTime" INTEGER;
