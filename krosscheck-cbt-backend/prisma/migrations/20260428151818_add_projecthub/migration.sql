-- CreateEnum
CREATE TYPE "ProjectType" AS ENUM ('ACADEMIC', 'PRACTICAL', 'HYBRID');

-- CreateEnum
CREATE TYPE "ProjectHubStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "RequestStatus" AS ENUM ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "BidStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'SUBMITTED', 'REVISION', 'COMPLETED', 'DISPUTED', 'CANCELLED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "EscrowStatus" AS ENUM ('HELD', 'RELEASED', 'REFUNDED', 'PARTIALLY_RELEASED');

-- CreateEnum
CREATE TYPE "DeliverableType" AS ENUM ('PDF', 'DOCX', 'ZIP', 'GITHUB_LINK', 'EXTERNAL_LINK', 'OTHER');

-- CreateEnum
CREATE TYPE "LicenseType" AS ENUM ('EXCLUSIVE', 'NON_EXCLUSIVE', 'PORTFOLIO');

-- CreateEnum
CREATE TYPE "CreatorTrack" AS ENUM ('ACADEMIC', 'PRACTICAL', 'BOTH');

-- CreateEnum
CREATE TYPE "HubVerificationStatus" AS ENUM ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "HubCreatorProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "orgId" TEXT,
    "bio" TEXT,
    "skills" TEXT[],
    "tracks" "CreatorTrack" NOT NULL DEFAULT 'BOTH',
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "verifiedAt" TIMESTAMP(3),
    "verificationFee" DECIMAL(65,30),
    "averageRating" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalReviews" INTEGER NOT NULL DEFAULT 0,
    "totalEarnings" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "completedOrders" INTEGER NOT NULL DEFAULT 0,
    "portfolioLinks" TEXT[],
    "socialLinks" JSONB,
    "availableForHire" BOOLEAN NOT NULL DEFAULT true,
    "responseTimeMins" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HubCreatorProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HubCreatorVerification" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "status" "HubVerificationStatus" NOT NULL DEFAULT 'PENDING',
    "plagiarismScore" DOUBLE PRECISION,
    "reviewerNotes" TEXT,
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "resubmittedAt" TIMESTAMP(3),
    "feePaid" BOOLEAN NOT NULL DEFAULT false,
    "feePaidAt" TIMESTAMP(3),
    "feeAmount" DECIMAL(65,30),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HubCreatorVerification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HubVerificationSample" (
    "id" TEXT NOT NULL,
    "verificationId" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "type" "DeliverableType" NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HubVerificationSample_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HubProject" (
    "id" TEXT NOT NULL,
    "orgId" TEXT,
    "creatorId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "shortDescription" TEXT,
    "category" "ProjectType" NOT NULL,
    "tags" TEXT[],
    "price" DECIMAL(65,30) NOT NULL,
    "originalPrice" DECIMAL(65,30),
    "licenseType" "LicenseType" NOT NULL DEFAULT 'NON_EXCLUSIVE',
    "institutionLevel" TEXT,
    "techStack" TEXT[],
    "chapters" INTEGER,
    "pageCount" INTEGER,
    "language" TEXT NOT NULL DEFAULT 'en',
    "status" "ProjectHubStatus" NOT NULL DEFAULT 'DRAFT',
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "totalSales" INTEGER NOT NULL DEFAULT 0,
    "averageRating" DOUBLE PRECISION,
    "totalReviews" INTEGER NOT NULL DEFAULT 0,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "previewFileUrl" TEXT,
    "thumbnailUrl" TEXT,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HubProject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HubProjectFile" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "type" "DeliverableType" NOT NULL,
    "sizeBytes" INTEGER,
    "isPreview" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HubProjectFile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HubTopic" (
    "id" TEXT NOT NULL,
    "orgId" TEXT,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "category" "ProjectType" NOT NULL,
    "tags" TEXT[],
    "institutionLevel" TEXT,
    "techStack" TEXT[],
    "difficulty" TEXT,
    "isTrending" BOOLEAN NOT NULL DEFAULT false,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "requestCount" INTEGER NOT NULL DEFAULT 0,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HubTopic_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HubProjectTopic" (
    "projectId" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,

    CONSTRAINT "HubProjectTopic_pkey" PRIMARY KEY ("projectId","topicId")
);

-- CreateTable
CREATE TABLE "HubRequest" (
    "id" TEXT NOT NULL,
    "orgId" TEXT,
    "userId" TEXT NOT NULL,
    "topicId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "requirements" TEXT,
    "budget" DECIMAL(65,30) NOT NULL,
    "deadline" TIMESTAMP(3) NOT NULL,
    "category" "ProjectType" NOT NULL,
    "institutionLevel" TEXT,
    "techStack" TEXT[],
    "deliverableTypes" "DeliverableType"[],
    "status" "RequestStatus" NOT NULL DEFAULT 'OPEN',
    "isPrivate" BOOLEAN NOT NULL DEFAULT false,
    "selectedBidId" TEXT,
    "assignedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HubRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HubBid" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "price" DECIMAL(65,30) NOT NULL,
    "deliveryDays" INTEGER NOT NULL,
    "proposal" TEXT NOT NULL,
    "sampleUrl" TEXT,
    "status" "BidStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HubBid_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HubOrder" (
    "id" TEXT NOT NULL,
    "orgId" TEXT,
    "buyerId" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "projectId" TEXT,
    "requestId" TEXT,
    "agreedPrice" DECIMAL(65,30) NOT NULL,
    "platformFee" DECIMAL(65,30) NOT NULL,
    "creatorShare" DECIMAL(65,30) NOT NULL,
    "deadline" TIMESTAMP(3) NOT NULL,
    "status" "OrderStatus" NOT NULL DEFAULT 'PENDING',
    "revisionCount" INTEGER NOT NULL DEFAULT 0,
    "maxRevisions" INTEGER NOT NULL DEFAULT 3,
    "lastRevisionNote" TEXT,
    "completedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "cancelReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "threadId" TEXT,

    CONSTRAINT "HubOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HubMilestone" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "dueDate" TIMESTAMP(3),
    "order" INTEGER NOT NULL DEFAULT 1,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "completedAt" TIMESTAMP(3),
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HubMilestone_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HubOrderDeliverable" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "type" "DeliverableType" NOT NULL,
    "sizeBytes" INTEGER,
    "revisionRound" INTEGER NOT NULL DEFAULT 1,
    "isFinal" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HubOrderDeliverable_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HubPayment" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "amount" DECIMAL(65,30) NOT NULL,
    "platformFee" DECIMAL(65,30) NOT NULL,
    "creatorShare" DECIMAL(65,30) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'NGN',
    "status" "EscrowStatus" NOT NULL DEFAULT 'HELD',
    "provider" TEXT,
    "providerRef" TEXT,
    "providerMeta" JSONB,
    "heldAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "releasedAt" TIMESTAMP(3),
    "refundedAt" TIMESTAMP(3),
    "partialAmount" DECIMAL(65,30),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HubPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HubReview" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "reviewerId" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "projectId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HubReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HubDispute" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "raisedBy" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "evidence" JSONB,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "resolution" TEXT,
    "resolvedBy" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "outcome" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HubDispute_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HubSettings" (
    "id" TEXT NOT NULL,
    "orgId" TEXT,
    "platformFeePercent" DOUBLE PRECISION NOT NULL DEFAULT 20,
    "verificationFee" DECIMAL(65,30) NOT NULL DEFAULT 5000,
    "autoReleaseAfterDays" INTEGER NOT NULL DEFAULT 3,
    "maxRevisions" INTEGER NOT NULL DEFAULT 3,
    "maxBidsPerRequest" INTEGER NOT NULL DEFAULT 20,
    "requestExpiryDays" INTEGER NOT NULL DEFAULT 30,
    "allowPublicStore" BOOLEAN NOT NULL DEFAULT true,
    "allowOpenRequests" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HubSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "HubCreatorProfile_userId_key" ON "HubCreatorProfile"("userId");

-- CreateIndex
CREATE INDEX "HubCreatorProfile_userId_idx" ON "HubCreatorProfile"("userId");

-- CreateIndex
CREATE INDEX "HubCreatorProfile_orgId_idx" ON "HubCreatorProfile"("orgId");

-- CreateIndex
CREATE INDEX "HubCreatorProfile_isVerified_idx" ON "HubCreatorProfile"("isVerified");

-- CreateIndex
CREATE UNIQUE INDEX "HubCreatorVerification_creatorId_key" ON "HubCreatorVerification"("creatorId");

-- CreateIndex
CREATE INDEX "HubCreatorVerification_status_idx" ON "HubCreatorVerification"("status");

-- CreateIndex
CREATE INDEX "HubVerificationSample_verificationId_idx" ON "HubVerificationSample"("verificationId");

-- CreateIndex
CREATE INDEX "HubProject_orgId_idx" ON "HubProject"("orgId");

-- CreateIndex
CREATE INDEX "HubProject_creatorId_idx" ON "HubProject"("creatorId");

-- CreateIndex
CREATE INDEX "HubProject_category_idx" ON "HubProject"("category");

-- CreateIndex
CREATE INDEX "HubProject_status_idx" ON "HubProject"("status");

-- CreateIndex
CREATE INDEX "HubProject_isFeatured_idx" ON "HubProject"("isFeatured");

-- CreateIndex
CREATE UNIQUE INDEX "HubProject_orgId_slug_key" ON "HubProject"("orgId", "slug");

-- CreateIndex
CREATE INDEX "HubProjectFile_projectId_idx" ON "HubProjectFile"("projectId");

-- CreateIndex
CREATE INDEX "HubTopic_orgId_idx" ON "HubTopic"("orgId");

-- CreateIndex
CREATE INDEX "HubTopic_category_idx" ON "HubTopic"("category");

-- CreateIndex
CREATE INDEX "HubTopic_isTrending_idx" ON "HubTopic"("isTrending");

-- CreateIndex
CREATE UNIQUE INDEX "HubTopic_orgId_slug_key" ON "HubTopic"("orgId", "slug");

-- CreateIndex
CREATE INDEX "HubRequest_orgId_idx" ON "HubRequest"("orgId");

-- CreateIndex
CREATE INDEX "HubRequest_userId_idx" ON "HubRequest"("userId");

-- CreateIndex
CREATE INDEX "HubRequest_status_idx" ON "HubRequest"("status");

-- CreateIndex
CREATE INDEX "HubRequest_category_idx" ON "HubRequest"("category");

-- CreateIndex
CREATE INDEX "HubRequest_deadline_idx" ON "HubRequest"("deadline");

-- CreateIndex
CREATE INDEX "HubBid_requestId_idx" ON "HubBid"("requestId");

-- CreateIndex
CREATE INDEX "HubBid_creatorId_idx" ON "HubBid"("creatorId");

-- CreateIndex
CREATE INDEX "HubBid_status_idx" ON "HubBid"("status");

-- CreateIndex
CREATE UNIQUE INDEX "HubBid_requestId_creatorId_key" ON "HubBid"("requestId", "creatorId");

-- CreateIndex
CREATE UNIQUE INDEX "HubOrder_requestId_key" ON "HubOrder"("requestId");

-- CreateIndex
CREATE INDEX "HubOrder_buyerId_idx" ON "HubOrder"("buyerId");

-- CreateIndex
CREATE INDEX "HubOrder_creatorId_idx" ON "HubOrder"("creatorId");

-- CreateIndex
CREATE INDEX "HubOrder_status_idx" ON "HubOrder"("status");

-- CreateIndex
CREATE INDEX "HubOrder_projectId_idx" ON "HubOrder"("projectId");

-- CreateIndex
CREATE INDEX "HubOrder_requestId_idx" ON "HubOrder"("requestId");

-- CreateIndex
CREATE INDEX "HubMilestone_orderId_idx" ON "HubMilestone"("orderId");

-- CreateIndex
CREATE INDEX "HubOrderDeliverable_orderId_idx" ON "HubOrderDeliverable"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "HubPayment_orderId_key" ON "HubPayment"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "HubPayment_providerRef_key" ON "HubPayment"("providerRef");

-- CreateIndex
CREATE INDEX "HubPayment_status_idx" ON "HubPayment"("status");

-- CreateIndex
CREATE INDEX "HubPayment_providerRef_idx" ON "HubPayment"("providerRef");

-- CreateIndex
CREATE INDEX "HubReview_targetId_idx" ON "HubReview"("targetId");

-- CreateIndex
CREATE INDEX "HubReview_projectId_idx" ON "HubReview"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "HubReview_orderId_reviewerId_key" ON "HubReview"("orderId", "reviewerId");

-- CreateIndex
CREATE UNIQUE INDEX "HubDispute_orderId_key" ON "HubDispute"("orderId");

-- CreateIndex
CREATE INDEX "HubDispute_status_idx" ON "HubDispute"("status");

-- CreateIndex
CREATE INDEX "HubDispute_raisedBy_idx" ON "HubDispute"("raisedBy");

-- CreateIndex
CREATE UNIQUE INDEX "HubSettings_orgId_key" ON "HubSettings"("orgId");

-- CreateIndex
CREATE INDEX "HubSettings_orgId_idx" ON "HubSettings"("orgId");

-- AddForeignKey
ALTER TABLE "HubCreatorProfile" ADD CONSTRAINT "HubCreatorProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HubCreatorVerification" ADD CONSTRAINT "HubCreatorVerification_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "HubCreatorProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HubVerificationSample" ADD CONSTRAINT "HubVerificationSample_verificationId_fkey" FOREIGN KEY ("verificationId") REFERENCES "HubCreatorVerification"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HubProject" ADD CONSTRAINT "HubProject_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "HubCreatorProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HubProjectFile" ADD CONSTRAINT "HubProjectFile_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "HubProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HubProjectTopic" ADD CONSTRAINT "HubProjectTopic_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "HubProject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HubProjectTopic" ADD CONSTRAINT "HubProjectTopic_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "HubTopic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HubRequest" ADD CONSTRAINT "HubRequest_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "HubTopic"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HubBid" ADD CONSTRAINT "HubBid_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "HubRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HubBid" ADD CONSTRAINT "HubBid_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "HubCreatorProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HubOrder" ADD CONSTRAINT "HubOrder_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "HubCreatorProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HubOrder" ADD CONSTRAINT "HubOrder_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "HubProject"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HubOrder" ADD CONSTRAINT "HubOrder_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "HubRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HubMilestone" ADD CONSTRAINT "HubMilestone_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "HubOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HubOrderDeliverable" ADD CONSTRAINT "HubOrderDeliverable_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "HubOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HubPayment" ADD CONSTRAINT "HubPayment_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "HubOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HubReview" ADD CONSTRAINT "HubReview_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "HubOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HubReview" ADD CONSTRAINT "HubReview_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES "HubCreatorProfile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HubReview" ADD CONSTRAINT "HubReview_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "HubProject"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HubDispute" ADD CONSTRAINT "HubDispute_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "HubOrder"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
