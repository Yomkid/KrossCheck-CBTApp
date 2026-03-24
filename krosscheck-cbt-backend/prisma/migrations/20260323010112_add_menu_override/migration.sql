-- CreateTable
CREATE TABLE "MenuOverride" (
    "id" TEXT NOT NULL,
    "menuId" TEXT NOT NULL,
    "orgId" TEXT,
    "isVisible" BOOLEAN NOT NULL DEFAULT false,
    "reason" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MenuOverride_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MenuOverride_menuId_idx" ON "MenuOverride"("menuId");

-- CreateIndex
CREATE INDEX "MenuOverride_orgId_idx" ON "MenuOverride"("orgId");

-- CreateIndex
CREATE UNIQUE INDEX "MenuOverride_menuId_orgId_key" ON "MenuOverride"("menuId", "orgId");

-- AddForeignKey
ALTER TABLE "MenuOverride" ADD CONSTRAINT "MenuOverride_menuId_fkey" FOREIGN KEY ("menuId") REFERENCES "Menu"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MenuOverride" ADD CONSTRAINT "MenuOverride_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
