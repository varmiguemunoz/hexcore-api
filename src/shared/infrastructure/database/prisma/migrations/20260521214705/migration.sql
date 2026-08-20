/*
  Warnings:

  - You are about to drop the column `treatment_provider_id` on the `case_treatments` table. All the data in the column will be lost.
  - Made the column `major_or_minor_injury` on table `cases` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "case_treatments" DROP CONSTRAINT "case_treatments_treatment_provider_id_fkey";

-- DropIndex
DROP INDEX "clinics_organization_id_active_idx";

-- AlterTable
ALTER TABLE "case_treatments" DROP COLUMN "treatment_provider_id";

-- AlterTable
ALTER TABLE "cases" ALTER COLUMN "major_or_minor_injury" SET NOT NULL,
ALTER COLUMN "major_or_minor_injury" SET DEFAULT 'unknown';

-- AlterTable
ALTER TABLE "medical_practice_areas" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "partner_contact_roles" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "practice_areas" ALTER COLUMN "updated_at" DROP DEFAULT;

-- CreateIndex
CREATE INDEX "partners_partner_type_organization_id_idx" ON "partners"("partner_type", "organization_id");

-- RenameIndex
ALTER INDEX "clinics_provider_name_organization_id_idx" RENAME TO "clinics_provider_doctor_name_organization_id_idx";
