-- CreateTable
CREATE TABLE "OlevelSubject" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "isGlobalCompulsory" BOOLEAN NOT NULL DEFAULT false,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OlevelSubject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CrosscheckCourse" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CrosscheckCourse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CourseOlevelRequirement" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "minGrade" INTEGER NOT NULL,
    "isCompulsory" BOOLEAN NOT NULL DEFAULT false,
    "groupKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CourseOlevelRequirement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CourseJambSubject" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "isCompulsory" BOOLEAN NOT NULL DEFAULT false,
    "groupKey" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CourseJambSubject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SchoolCategory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SchoolCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "School" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "ownership" TEXT NOT NULL,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "School_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SchoolCourse" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SchoolCourse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdmissionYear" (
    "id" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdmissionYear_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JambGeneralCutoff" (
    "id" TEXT NOT NULL,
    "admissionYearId" TEXT NOT NULL,
    "schoolCategoryId" TEXT NOT NULL,
    "minScore" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JambGeneralCutoff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CourseCutoff" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "recommendedScore" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CourseCutoff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SchoolCourseCutoff" (
    "id" TEXT NOT NULL,
    "admissionYearId" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "cutoffScore" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SchoolCourseCutoff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SchoolCourseSubjectOverride" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "ruleType" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SchoolCourseSubjectOverride_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AcademicProfile" (
    "id" TEXT NOT NULL,
    "createdByUserId" TEXT NOT NULL,
    "fullName" TEXT,
    "jambScore" INTEGER,
    "jambYear" INTEGER,
    "sittings" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OlevelResult" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "grade" INTEGER NOT NULL,
    "sitting" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OlevelResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JambSubject" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "score" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JambSubject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CrosscheckRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "schoolId" TEXT,
    "admissionYearId" TEXT NOT NULL,
    "finalCutoff" INTEGER,
    "eligibilityStatus" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CrosscheckRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CrosscheckFailReason" (
    "id" TEXT NOT NULL,
    "crosscheckId" TEXT NOT NULL,
    "reasonType" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CrosscheckFailReason_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OlevelSubject_code_key" ON "OlevelSubject"("code");

-- CreateIndex
CREATE INDEX "CourseOlevelRequirement_courseId_idx" ON "CourseOlevelRequirement"("courseId");

-- CreateIndex
CREATE INDEX "CourseOlevelRequirement_subjectId_idx" ON "CourseOlevelRequirement"("subjectId");

-- CreateIndex
CREATE UNIQUE INDEX "CourseOlevelRequirement_courseId_subjectId_key" ON "CourseOlevelRequirement"("courseId", "subjectId");

-- CreateIndex
CREATE INDEX "CourseJambSubject_courseId_idx" ON "CourseJambSubject"("courseId");

-- CreateIndex
CREATE INDEX "CourseJambSubject_subjectId_idx" ON "CourseJambSubject"("subjectId");

-- CreateIndex
CREATE UNIQUE INDEX "CourseJambSubject_courseId_subjectId_key" ON "CourseJambSubject"("courseId", "subjectId");

-- CreateIndex
CREATE UNIQUE INDEX "SchoolCategory_code_key" ON "SchoolCategory"("code");

-- CreateIndex
CREATE INDEX "SchoolCourse_schoolId_idx" ON "SchoolCourse"("schoolId");

-- CreateIndex
CREATE INDEX "SchoolCourse_courseId_idx" ON "SchoolCourse"("courseId");

-- CreateIndex
CREATE UNIQUE INDEX "SchoolCourse_schoolId_courseId_key" ON "SchoolCourse"("schoolId", "courseId");

-- CreateIndex
CREATE UNIQUE INDEX "AdmissionYear_year_key" ON "AdmissionYear"("year");

-- CreateIndex
CREATE INDEX "JambGeneralCutoff_admissionYearId_idx" ON "JambGeneralCutoff"("admissionYearId");

-- CreateIndex
CREATE INDEX "JambGeneralCutoff_schoolCategoryId_idx" ON "JambGeneralCutoff"("schoolCategoryId");

-- CreateIndex
CREATE UNIQUE INDEX "JambGeneralCutoff_admissionYearId_schoolCategoryId_key" ON "JambGeneralCutoff"("admissionYearId", "schoolCategoryId");

-- CreateIndex
CREATE INDEX "CourseCutoff_courseId_idx" ON "CourseCutoff"("courseId");

-- CreateIndex
CREATE UNIQUE INDEX "CourseCutoff_courseId_key" ON "CourseCutoff"("courseId");

-- CreateIndex
CREATE INDEX "SchoolCourseCutoff_admissionYearId_idx" ON "SchoolCourseCutoff"("admissionYearId");

-- CreateIndex
CREATE INDEX "SchoolCourseCutoff_schoolId_idx" ON "SchoolCourseCutoff"("schoolId");

-- CreateIndex
CREATE INDEX "SchoolCourseCutoff_courseId_idx" ON "SchoolCourseCutoff"("courseId");

-- CreateIndex
CREATE UNIQUE INDEX "SchoolCourseCutoff_admissionYearId_schoolId_courseId_key" ON "SchoolCourseCutoff"("admissionYearId", "schoolId", "courseId");

-- CreateIndex
CREATE INDEX "SchoolCourseSubjectOverride_schoolId_idx" ON "SchoolCourseSubjectOverride"("schoolId");

-- CreateIndex
CREATE INDEX "SchoolCourseSubjectOverride_courseId_idx" ON "SchoolCourseSubjectOverride"("courseId");

-- CreateIndex
CREATE INDEX "SchoolCourseSubjectOverride_subjectId_idx" ON "SchoolCourseSubjectOverride"("subjectId");

-- CreateIndex
CREATE UNIQUE INDEX "SchoolCourseSubjectOverride_schoolId_courseId_subjectId_key" ON "SchoolCourseSubjectOverride"("schoolId", "courseId", "subjectId");

-- CreateIndex
CREATE INDEX "AcademicProfile_createdByUserId_idx" ON "AcademicProfile"("createdByUserId");

-- CreateIndex
CREATE INDEX "OlevelResult_profileId_idx" ON "OlevelResult"("profileId");

-- CreateIndex
CREATE INDEX "OlevelResult_subjectId_idx" ON "OlevelResult"("subjectId");

-- CreateIndex
CREATE UNIQUE INDEX "OlevelResult_profileId_subjectId_sitting_key" ON "OlevelResult"("profileId", "subjectId", "sitting");

-- CreateIndex
CREATE INDEX "JambSubject_profileId_idx" ON "JambSubject"("profileId");

-- CreateIndex
CREATE INDEX "JambSubject_subjectId_idx" ON "JambSubject"("subjectId");

-- CreateIndex
CREATE UNIQUE INDEX "JambSubject_profileId_subjectId_key" ON "JambSubject"("profileId", "subjectId");

-- CreateIndex
CREATE INDEX "CrosscheckRequest_userId_idx" ON "CrosscheckRequest"("userId");

-- CreateIndex
CREATE INDEX "CrosscheckRequest_courseId_idx" ON "CrosscheckRequest"("courseId");

-- CreateIndex
CREATE INDEX "CrosscheckRequest_admissionYearId_idx" ON "CrosscheckRequest"("admissionYearId");

-- AddForeignKey
ALTER TABLE "CourseOlevelRequirement" ADD CONSTRAINT "CourseOlevelRequirement_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "CrosscheckCourse"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourseOlevelRequirement" ADD CONSTRAINT "CourseOlevelRequirement_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "OlevelSubject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourseJambSubject" ADD CONSTRAINT "CourseJambSubject_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "CrosscheckCourse"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourseJambSubject" ADD CONSTRAINT "CourseJambSubject_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "OlevelSubject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "School" ADD CONSTRAINT "School_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "SchoolCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SchoolCourse" ADD CONSTRAINT "SchoolCourse_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SchoolCourse" ADD CONSTRAINT "SchoolCourse_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "CrosscheckCourse"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JambGeneralCutoff" ADD CONSTRAINT "JambGeneralCutoff_admissionYearId_fkey" FOREIGN KEY ("admissionYearId") REFERENCES "AdmissionYear"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JambGeneralCutoff" ADD CONSTRAINT "JambGeneralCutoff_schoolCategoryId_fkey" FOREIGN KEY ("schoolCategoryId") REFERENCES "SchoolCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourseCutoff" ADD CONSTRAINT "CourseCutoff_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "CrosscheckCourse"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SchoolCourseCutoff" ADD CONSTRAINT "SchoolCourseCutoff_admissionYearId_fkey" FOREIGN KEY ("admissionYearId") REFERENCES "AdmissionYear"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SchoolCourseCutoff" ADD CONSTRAINT "SchoolCourseCutoff_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SchoolCourseCutoff" ADD CONSTRAINT "SchoolCourseCutoff_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "CrosscheckCourse"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SchoolCourseSubjectOverride" ADD CONSTRAINT "SchoolCourseSubjectOverride_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SchoolCourseSubjectOverride" ADD CONSTRAINT "SchoolCourseSubjectOverride_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "CrosscheckCourse"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SchoolCourseSubjectOverride" ADD CONSTRAINT "SchoolCourseSubjectOverride_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "OlevelSubject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AcademicProfile" ADD CONSTRAINT "AcademicProfile_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OlevelResult" ADD CONSTRAINT "OlevelResult_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "AcademicProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OlevelResult" ADD CONSTRAINT "OlevelResult_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "OlevelSubject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JambSubject" ADD CONSTRAINT "JambSubject_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "AcademicProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JambSubject" ADD CONSTRAINT "JambSubject_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "OlevelSubject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CrosscheckRequest" ADD CONSTRAINT "CrosscheckRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CrosscheckRequest" ADD CONSTRAINT "CrosscheckRequest_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "AcademicProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CrosscheckRequest" ADD CONSTRAINT "CrosscheckRequest_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "CrosscheckCourse"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CrosscheckRequest" ADD CONSTRAINT "CrosscheckRequest_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CrosscheckRequest" ADD CONSTRAINT "CrosscheckRequest_admissionYearId_fkey" FOREIGN KEY ("admissionYearId") REFERENCES "AdmissionYear"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CrosscheckFailReason" ADD CONSTRAINT "CrosscheckFailReason_crosscheckId_fkey" FOREIGN KEY ("crosscheckId") REFERENCES "CrosscheckRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;
