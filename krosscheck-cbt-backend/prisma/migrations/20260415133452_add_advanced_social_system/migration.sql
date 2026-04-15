-- CreateEnum
CREATE TYPE "SocialModerationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'FLAGGED');

-- CreateEnum
CREATE TYPE "SocialContextType" AS ENUM ('FORUM', 'USER', 'COURSE', 'GROUP');

-- CreateEnum
CREATE TYPE "SocialVisibility" AS ENUM ('PUBLIC', 'FOLLOWERS_ONLY', 'PRIVATE');

-- CreateEnum
CREATE TYPE "SocialReactionType" AS ENUM ('LIKE', 'LOVE', 'HAHA', 'SAD', 'ANGRY');

-- CreateTable
CREATE TABLE "SocialContentType" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "icon" TEXT,
    "color" TEXT,
    "settings" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SocialContentType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialCategory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "parentId" TEXT,
    "icon" TEXT,
    "color" TEXT,
    "type" TEXT NOT NULL DEFAULT 'TOPIC',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SocialCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialContent" (
    "id" TEXT NOT NULL,
    "contentTypeId" TEXT NOT NULL,
    "categoryId" TEXT,
    "authorId" TEXT NOT NULL,
    "title" TEXT,
    "body" TEXT,
    "bodyJson" JSONB,
    "media" JSONB,
    "attachments" JSONB,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "likeCount" INTEGER NOT NULL DEFAULT 0,
    "commentCount" INTEGER NOT NULL DEFAULT 0,
    "shareCount" INTEGER NOT NULL DEFAULT 0,
    "repostCount" INTEGER NOT NULL DEFAULT 0,
    "bookmarkCount" INTEGER NOT NULL DEFAULT 0,
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "isLocked" BOOLEAN NOT NULL DEFAULT false,
    "isSensitive" BOOLEAN NOT NULL DEFAULT false,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "moderationStatus" "SocialModerationStatus" NOT NULL DEFAULT 'PENDING',
    "moderatedBy" TEXT,
    "moderatedAt" TIMESTAMP(3),
    "moderationNote" TEXT,
    "characterLimit" INTEGER NOT NULL DEFAULT 280,
    "isLongForm" BOOLEAN NOT NULL DEFAULT false,
    "contextType" "SocialContextType" NOT NULL,
    "contextId" TEXT NOT NULL,
    "parentId" TEXT,
    "rootId" TEXT,
    "visibility" "SocialVisibility" NOT NULL DEFAULT 'PUBLIC',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "publishedAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),
    "forumId" TEXT,

    CONSTRAINT "SocialContent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialHashtag" (
    "id" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    "useCount" INTEGER NOT NULL DEFAULT 0,
    "lastUsedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SocialHashtag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialContentHashtag" (
    "id" TEXT NOT NULL,
    "contentId" TEXT NOT NULL,
    "hashtagId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SocialContentHashtag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialMention" (
    "id" TEXT NOT NULL,
    "contentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "position" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SocialMention_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialLike" (
    "id" TEXT NOT NULL,
    "contentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reaction" "SocialReactionType" NOT NULL DEFAULT 'LIKE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SocialLike_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialBookmark" (
    "id" TEXT NOT NULL,
    "contentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SocialBookmark_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialView" (
    "id" TEXT NOT NULL,
    "contentId" TEXT NOT NULL,
    "userId" TEXT,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SocialView_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialFollow" (
    "id" TEXT NOT NULL,
    "followerId" TEXT NOT NULL,
    "followingId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SocialFollow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialBlock" (
    "id" TEXT NOT NULL,
    "blockerId" TEXT NOT NULL,
    "blockedId" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'BLOCK',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SocialBlock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialTrending" (
    "id" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "position" INTEGER NOT NULL,
    "volume" INTEGER NOT NULL,
    "change" TEXT NOT NULL,
    "calculatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SocialTrending_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialForum" (
    "id" TEXT NOT NULL,
    "orgId" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "icon" TEXT,
    "banner" TEXT,
    "rules" TEXT,
    "isPublic" BOOLEAN NOT NULL DEFAULT true,
    "isLocked" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SocialForum_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SocialContentType_name_key" ON "SocialContentType"("name");

-- CreateIndex
CREATE UNIQUE INDEX "SocialContentType_slug_key" ON "SocialContentType"("slug");

-- CreateIndex
CREATE INDEX "SocialContentType_isActive_idx" ON "SocialContentType"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "SocialCategory_name_key" ON "SocialCategory"("name");

-- CreateIndex
CREATE UNIQUE INDEX "SocialCategory_slug_key" ON "SocialCategory"("slug");

-- CreateIndex
CREATE INDEX "SocialCategory_type_idx" ON "SocialCategory"("type");

-- CreateIndex
CREATE INDEX "SocialContent_contentTypeId_idx" ON "SocialContent"("contentTypeId");

-- CreateIndex
CREATE INDEX "SocialContent_authorId_idx" ON "SocialContent"("authorId");

-- CreateIndex
CREATE INDEX "SocialContent_parentId_idx" ON "SocialContent"("parentId");

-- CreateIndex
CREATE INDEX "SocialContent_rootId_idx" ON "SocialContent"("rootId");

-- CreateIndex
CREATE INDEX "SocialContent_contextType_contextId_idx" ON "SocialContent"("contextType", "contextId");

-- CreateIndex
CREATE INDEX "SocialContent_createdAt_idx" ON "SocialContent"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "SocialContent_visibility_idx" ON "SocialContent"("visibility");

-- CreateIndex
CREATE INDEX "SocialContent_moderationStatus_idx" ON "SocialContent"("moderationStatus");

-- CreateIndex
CREATE INDEX "SocialContent_deletedAt_idx" ON "SocialContent"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "SocialHashtag_tag_key" ON "SocialHashtag"("tag");

-- CreateIndex
CREATE INDEX "SocialHashtag_tag_idx" ON "SocialHashtag"("tag");

-- CreateIndex
CREATE INDEX "SocialHashtag_useCount_idx" ON "SocialHashtag"("useCount");

-- CreateIndex
CREATE UNIQUE INDEX "SocialContentHashtag_contentId_hashtagId_key" ON "SocialContentHashtag"("contentId", "hashtagId");

-- CreateIndex
CREATE INDEX "SocialMention_userId_idx" ON "SocialMention"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "SocialMention_contentId_userId_key" ON "SocialMention"("contentId", "userId");

-- CreateIndex
CREATE INDEX "SocialLike_contentId_idx" ON "SocialLike"("contentId");

-- CreateIndex
CREATE INDEX "SocialLike_userId_idx" ON "SocialLike"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "SocialLike_contentId_userId_key" ON "SocialLike"("contentId", "userId");

-- CreateIndex
CREATE INDEX "SocialBookmark_userId_idx" ON "SocialBookmark"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "SocialBookmark_contentId_userId_key" ON "SocialBookmark"("contentId", "userId");

-- CreateIndex
CREATE INDEX "SocialView_contentId_idx" ON "SocialView"("contentId");

-- CreateIndex
CREATE INDEX "SocialView_createdAt_idx" ON "SocialView"("createdAt");

-- CreateIndex
CREATE INDEX "SocialFollow_followerId_idx" ON "SocialFollow"("followerId");

-- CreateIndex
CREATE INDEX "SocialFollow_followingId_idx" ON "SocialFollow"("followingId");

-- CreateIndex
CREATE UNIQUE INDEX "SocialFollow_followerId_followingId_key" ON "SocialFollow"("followerId", "followingId");

-- CreateIndex
CREATE UNIQUE INDEX "SocialBlock_blockerId_blockedId_key" ON "SocialBlock"("blockerId", "blockedId");

-- CreateIndex
CREATE INDEX "SocialTrending_calculatedAt_idx" ON "SocialTrending"("calculatedAt");

-- CreateIndex
CREATE INDEX "SocialTrending_score_idx" ON "SocialTrending"("score");

-- CreateIndex
CREATE INDEX "SocialForum_orgId_idx" ON "SocialForum"("orgId");

-- AddForeignKey
ALTER TABLE "SocialCategory" ADD CONSTRAINT "SocialCategory_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "SocialCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialContent" ADD CONSTRAINT "SocialContent_contentTypeId_fkey" FOREIGN KEY ("contentTypeId") REFERENCES "SocialContentType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialContent" ADD CONSTRAINT "SocialContent_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "SocialCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialContent" ADD CONSTRAINT "SocialContent_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "SocialContent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialContent" ADD CONSTRAINT "SocialContent_rootId_fkey" FOREIGN KEY ("rootId") REFERENCES "SocialContent"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialContent" ADD CONSTRAINT "SocialContent_forumId_fkey" FOREIGN KEY ("forumId") REFERENCES "SocialForum"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialContentHashtag" ADD CONSTRAINT "SocialContentHashtag_contentId_fkey" FOREIGN KEY ("contentId") REFERENCES "SocialContent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialContentHashtag" ADD CONSTRAINT "SocialContentHashtag_hashtagId_fkey" FOREIGN KEY ("hashtagId") REFERENCES "SocialHashtag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialMention" ADD CONSTRAINT "SocialMention_contentId_fkey" FOREIGN KEY ("contentId") REFERENCES "SocialContent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialLike" ADD CONSTRAINT "SocialLike_contentId_fkey" FOREIGN KEY ("contentId") REFERENCES "SocialContent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialBookmark" ADD CONSTRAINT "SocialBookmark_contentId_fkey" FOREIGN KEY ("contentId") REFERENCES "SocialContent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialView" ADD CONSTRAINT "SocialView_contentId_fkey" FOREIGN KEY ("contentId") REFERENCES "SocialContent"("id") ON DELETE CASCADE ON UPDATE CASCADE;
