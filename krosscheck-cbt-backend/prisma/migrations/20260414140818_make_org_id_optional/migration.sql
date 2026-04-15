-- DropForeignKey
ALTER TABLE "Exam" DROP CONSTRAINT "Exam_orgId_fkey";

-- DropForeignKey
ALTER TABLE "Upload" DROP CONSTRAINT "Upload_orgId_fkey";

-- AlterTable
ALTER TABLE "Achievement" ALTER COLUMN "orgId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "CertificateTemplate" ALTER COLUMN "orgId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Coupon" ALTER COLUMN "orgId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Course" ALTER COLUMN "orgId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "CourseBundle" ALTER COLUMN "orgId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "CourseCategory" ALTER COLUMN "orgId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "CourseTag" ALTER COLUMN "orgId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Exam" ALTER COLUMN "orgId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "LearningPath" ALTER COLUMN "orgId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Upload" ALTER COLUMN "orgId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "Exam" ADD CONSTRAINT "Exam_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Upload" ADD CONSTRAINT "Upload_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;
