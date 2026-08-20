-- AlterEnum
ALTER TYPE "enum_email_audits_status" ADD VALUE 'temporary_failure';

-- AlterTable
ALTER TABLE "email_audits" ADD COLUMN "opened_at" TIMESTAMPTZ(6);

-- DropIndex
DROP INDEX "email_audits_source_tracking_id_idx";

-- CreateIndex
CREATE UNIQUE INDEX "email_audits_source_tracking_id_key" ON "email_audits"("source_tracking_id");
