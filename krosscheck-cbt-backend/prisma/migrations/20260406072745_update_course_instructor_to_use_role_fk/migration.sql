/*
  Warnings:

  - You are about to drop the column `role` on the `CourseInstructor` table. All the data in the column will be lost.
  - Added the required column `roleId` to the `CourseInstructor` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "CourseInstructor" DROP COLUMN "role",
ADD COLUMN     "roleId" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "CourseInstructor_roleId_idx" ON "CourseInstructor"("roleId");

-- AddForeignKey
ALTER TABLE "CourseInstructor" ADD CONSTRAINT "CourseInstructor_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
