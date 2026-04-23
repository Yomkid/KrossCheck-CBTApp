/*
  Warnings:

  - A unique constraint covering the columns `[userId,orgId]` on the table `NotificationPreference` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "NotificationPreference_userId_orgId_key" ON "NotificationPreference"("userId", "orgId");
