-- CreateEnum
CREATE TYPE "enum_cases_priority" AS ENUM ('low', 'medium', 'high');
CREATE TYPE "enum_cases_injury_severity" AS ENUM ('unknown', 'major', 'minor');
CREATE TYPE "enum_cases_payment_status" AS ENUM ('pending', 'partial', 'paid', 'overdue');

-- AlterTable
ALTER TABLE "cases" 
ALTER COLUMN "priority" TYPE "enum_cases_priority" USING "priority"::"enum_cases_priority",
ALTER COLUMN "major_or_minor_injury" TYPE "enum_cases_injury_severity" USING "major_or_minor_injury"::"enum_cases_injury_severity",
ALTER COLUMN "payment_status" TYPE "enum_cases_payment_status" USING "payment_status"::"enum_cases_payment_status";
