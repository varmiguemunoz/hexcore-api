-- DropForeignKey
ALTER TABLE "comm_a2p_consent_attestations" DROP CONSTRAINT "comm_a2p_consent_attestations_attested_by_user_id_fkey";

-- DropForeignKey
ALTER TABLE "comm_a2p_consent_attestations" DROP CONSTRAINT "comm_a2p_consent_attestations_organization_id_fkey";

-- AlterTable
ALTER TABLE "comm_a2p_consent_attestations" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AddForeignKey
ALTER TABLE "comm_a2p_consent_attestations" ADD CONSTRAINT "comm_a2p_consent_attestations_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comm_a2p_consent_attestations" ADD CONSTRAINT "comm_a2p_consent_attestations_attested_by_user_id_fkey" FOREIGN KEY ("attested_by_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
