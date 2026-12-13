-- AlterTable
ALTER TABLE "User" ALTER COLUMN "preferredCurrency" SET DEFAULT 'INR';

-- AlterTable
ALTER TABLE "Trip" ALTER COLUMN "currency" SET DEFAULT 'INR';

-- AlterTable
ALTER TABLE "TripBudget" ALTER COLUMN "currency" SET DEFAULT 'INR';

-- AlterTable
ALTER TABLE "Expense" ALTER COLUMN "currency" SET DEFAULT 'INR';
