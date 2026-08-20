-- DropForeignKey
ALTER TABLE "comm_a2p_registrations" DROP CONSTRAINT "comm_a2p_registrations_organization_id_fkey";

-- DropForeignKey
ALTER TABLE "comm_conversations" DROP CONSTRAINT "comm_conversations_assigned_to_id_fkey";

-- DropForeignKey
ALTER TABLE "comm_conversations" DROP CONSTRAINT "comm_conversations_contact_id_fkey";

-- DropForeignKey
ALTER TABLE "comm_conversations" DROP CONSTRAINT "comm_conversations_organization_id_fkey";

-- DropForeignKey
ALTER TABLE "comm_messages" DROP CONSTRAINT "comm_messages_conversation_id_fkey";

-- DropForeignKey
ALTER TABLE "comm_messages" DROP CONSTRAINT "comm_messages_sent_by_user_id_fkey";

-- DropIndex
DROP INDEX "case_treatments_treatment_provider_id_idx";

-- DropIndex
DROP INDEX "comm_messages_twilio_sid_idx";

-- AlterTable
ALTER TABLE "comm_a2p_registrations" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "comm_conversations" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "comm_messages" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "medical_referrals" ALTER COLUMN "icd_codes" DROP DEFAULT;

-- AlterTable
ALTER TABLE "organizations" ALTER COLUMN "mfa_required" SET DEFAULT false;

-- AddForeignKey
ALTER TABLE "comm_conversations" ADD CONSTRAINT "comm_conversations_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comm_conversations" ADD CONSTRAINT "comm_conversations_contact_id_fkey" FOREIGN KEY ("contact_id") REFERENCES "contacts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comm_conversations" ADD CONSTRAINT "comm_conversations_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comm_messages" ADD CONSTRAINT "comm_messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "comm_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comm_messages" ADD CONSTRAINT "comm_messages_sent_by_user_id_fkey" FOREIGN KEY ("sent_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comm_a2p_registrations" ADD CONSTRAINT "comm_a2p_registrations_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- RenameIndex
ALTER INDEX "comm_conversations_status_org_idx" RENAME TO "comm_conversations_status_organization_id_idx";

-- RenameIndex
ALTER INDEX "comm_messages_created_at_idx" RENAME TO "comm_messages_conversation_id_created_at_idx";

-- RenameIndex
ALTER INDEX "walkin_queue_organization_id_clinic_location_id_status_check_in" RENAME TO "walkin_queue_organization_id_clinic_location_id_status_chec_idx";
