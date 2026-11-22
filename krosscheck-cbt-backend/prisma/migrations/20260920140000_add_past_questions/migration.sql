-- CreateEnum
CREATE TYPE "PastQuestionStatus" AS ENUM ('PENDING_REVIEW', 'NEEDS_CORRECTION', 'APPROVED', 'REJECTED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "PastQuestionSemester" AS ENUM ('FIRST', 'SECOND', 'THIRD', 'OTHER');

-- CreateTable
CREATE TABLE "PastQuestion" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "institution" TEXT NOT NULL,
    "school" TEXT,
    "department" TEXT,
    "programme" TEXT,
    "level" TEXT,
    "semester" "PastQuestionSemester",
    "courseCode" TEXT NOT NULL,
    "courseTitle" TEXT NOT NULL,
    "academicSession" TEXT,
    "examinationYear" INTEGER NOT NULL,
    "examinationType" TEXT,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" "PastQuestionStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "uploadId" TEXT NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "reviewedById" TEXT,
    "reviewNote" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "downloadCount" INTEGER NOT NULL DEFAULT 0,
    "solutionRequestCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "orgId" TEXT,

    CONSTRAINT "PastQuestion_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PastQuestionDownload" (
    "id" TEXT NOT NULL,
    "pastQuestionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PastQuestionDownload_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PastQuestionSolutionRequest" (
    "id" TEXT NOT NULL,
    "pastQuestionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PastQuestionSolutionRequest_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PastQuestionReport" (
    "id" TEXT NOT NULL,
    "pastQuestionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "details" TEXT,
    "resolved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    CONSTRAINT "PastQuestionReport_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PastQuestion_slug_key" ON "PastQuestion"("slug");
CREATE UNIQUE INDEX "PastQuestion_uploadId_key" ON "PastQuestion"("uploadId");
CREATE INDEX "PastQuestion_status_publishedAt_idx" ON "PastQuestion"("status", "publishedAt");
CREATE INDEX "PastQuestion_institution_department_idx" ON "PastQuestion"("institution", "department");
CREATE INDEX "PastQuestion_courseCode_examinationYear_idx" ON "PastQuestion"("courseCode", "examinationYear");
CREATE INDEX "PastQuestion_uploadedById_status_idx" ON "PastQuestion"("uploadedById", "status");
CREATE INDEX "PastQuestion_orgId_idx" ON "PastQuestion"("orgId");
CREATE INDEX "PastQuestionDownload_pastQuestionId_createdAt_idx" ON "PastQuestionDownload"("pastQuestionId", "createdAt");
CREATE INDEX "PastQuestionDownload_userId_createdAt_idx" ON "PastQuestionDownload"("userId", "createdAt");
CREATE UNIQUE INDEX "PastQuestionSolutionRequest_pastQuestionId_userId_key" ON "PastQuestionSolutionRequest"("pastQuestionId", "userId");
CREATE INDEX "PastQuestionSolutionRequest_pastQuestionId_createdAt_idx" ON "PastQuestionSolutionRequest"("pastQuestionId", "createdAt");
CREATE INDEX "PastQuestionReport_pastQuestionId_resolved_idx" ON "PastQuestionReport"("pastQuestionId", "resolved");
CREATE INDEX "PastQuestionReport_userId_createdAt_idx" ON "PastQuestionReport"("userId", "createdAt");

ALTER TABLE "PastQuestion" ADD CONSTRAINT "PastQuestion_uploadId_fkey" FOREIGN KEY ("uploadId") REFERENCES "Upload"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PastQuestion" ADD CONSTRAINT "PastQuestion_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PastQuestion" ADD CONSTRAINT "PastQuestion_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PastQuestion" ADD CONSTRAINT "PastQuestion_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PastQuestionDownload" ADD CONSTRAINT "PastQuestionDownload_pastQuestionId_fkey" FOREIGN KEY ("pastQuestionId") REFERENCES "PastQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PastQuestionDownload" ADD CONSTRAINT "PastQuestionDownload_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PastQuestionSolutionRequest" ADD CONSTRAINT "PastQuestionSolutionRequest_pastQuestionId_fkey" FOREIGN KEY ("pastQuestionId") REFERENCES "PastQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PastQuestionSolutionRequest" ADD CONSTRAINT "PastQuestionSolutionRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PastQuestionReport" ADD CONSTRAINT "PastQuestionReport_pastQuestionId_fkey" FOREIGN KEY ("pastQuestionId") REFERENCES "PastQuestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PastQuestionReport" ADD CONSTRAINT "PastQuestionReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- The system admin bypasses permission checks, while these permissions can be
-- assigned to contributor/reviewer roles from the existing role manager.
INSERT INTO "Permission" ("id", "name", "description", "createdAt", "updatedAt")
SELECT '7f9ddde0-27a4-4dc4-bfbf-02cd3f7e46ad', 'PAST_QUESTIONS_REVIEW', 'Review and moderate past-question submissions', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "Permission" WHERE "orgId" IS NULL AND "name" = 'PAST_QUESTIONS_REVIEW');

INSERT INTO "Permission" ("id", "name", "description", "createdAt", "updatedAt")
SELECT 'eed0b606-71ab-4da8-8f48-30d0599ce94f', 'PAST_QUESTIONS_MANAGE', 'Manage the past-question library and reports', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "Permission" WHERE "orgId" IS NULL AND "name" = 'PAST_QUESTIONS_MANAGE');
