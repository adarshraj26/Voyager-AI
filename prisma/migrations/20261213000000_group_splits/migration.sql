-- AlterTable
ALTER TABLE "Trip" ADD COLUMN "participants" JSONB;

-- AlterTable
ALTER TABLE "Expense" ADD COLUMN "paidBy" TEXT;
ALTER TABLE "Expense" ADD COLUMN "splitBetween" JSONB;
