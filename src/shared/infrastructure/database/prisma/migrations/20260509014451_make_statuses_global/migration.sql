/*
  Warnings:

  - You are about to drop the column `created_at` on the `case_statuses` table. All the data in the column will be lost.
  - You are about to drop the column `organization_id` on the `case_statuses` table. All the data in the column will be lost.
  - You are about to drop the column `updated_at` on the `case_statuses` table. All the data in the column will be lost.
  - You are about to drop the column `created_at` on the `lead_statuses` table. All the data in the column will be lost.
  - You are about to drop the column `organization_id` on the `lead_statuses` table. All the data in the column will be lost.
  - You are about to drop the column `updated_at` on the `lead_statuses` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[code]` on the table `case_statuses` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[code]` on the table `lead_statuses` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "case_statuses" DROP CONSTRAINT "case_statuses_organization_id_fkey";

-- DropForeignKey
ALTER TABLE "lead_statuses" DROP CONSTRAINT "lead_statuses_organization_id_fkey";

-- DropIndex
DROP INDEX "case_statuses_organization_id_code_key";

-- DropIndex
DROP INDEX "case_statuses_organization_id_idx";

-- DropIndex
DROP INDEX "lead_statuses_organization_id_code_key";

-- DropIndex
DROP INDEX "lead_statuses_organization_id_idx";

-- AlterTable
ALTER TABLE "case_statuses" DROP COLUMN "created_at",
DROP COLUMN "organization_id",
DROP COLUMN "updated_at";

-- AlterTable
ALTER TABLE "lead_statuses" DROP COLUMN "created_at",
DROP COLUMN "organization_id",
DROP COLUMN "updated_at";

-- CreateIndex
CREATE UNIQUE INDEX "case_statuses_code_key" ON "case_statuses"("code");

-- CreateIndex
CREATE UNIQUE INDEX "lead_statuses_code_key" ON "lead_statuses"("code");
