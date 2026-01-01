/*
  Warnings:

  - A unique constraint covering the columns `[name]` on the table `CrosscheckCourse` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "CrosscheckCourse_name_key" ON "CrosscheckCourse"("name");
