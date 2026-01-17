-- CreateTable
CREATE TABLE "Sector" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "Sector_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SectorExam" (
    "id" TEXT NOT NULL,
    "sectorId" TEXT NOT NULL,
    "examId" TEXT NOT NULL,

    CONSTRAINT "SectorExam_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "SectorExam" ADD CONSTRAINT "SectorExam_sectorId_fkey" FOREIGN KEY ("sectorId") REFERENCES "Sector"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SectorExam" ADD CONSTRAINT "SectorExam_examId_fkey" FOREIGN KEY ("examId") REFERENCES "Exam"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
