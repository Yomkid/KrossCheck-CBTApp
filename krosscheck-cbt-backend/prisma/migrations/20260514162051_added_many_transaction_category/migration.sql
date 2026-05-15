-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "TransactionCategory" ADD VALUE 'COURSE_PURCHASE';
ALTER TYPE "TransactionCategory" ADD VALUE 'SUBSCRIBE';
ALTER TYPE "TransactionCategory" ADD VALUE 'UNSUBSCRIBE';
ALTER TYPE "TransactionCategory" ADD VALUE 'PURCHASE';
ALTER TYPE "TransactionCategory" ADD VALUE 'TRANSFER';
ALTER TYPE "TransactionCategory" ADD VALUE 'CREDIT';
ALTER TYPE "TransactionCategory" ADD VALUE 'DEBIT';
ALTER TYPE "TransactionCategory" ADD VALUE 'PAID';
