-- DropForeignKey
ALTER TABLE "orders" DROP CONSTRAINT "orders_attorney_partner_id_fkey";

-- DropForeignKey
ALTER TABLE "orders" DROP CONSTRAINT "orders_created_by_fkey";

-- DropForeignKey
ALTER TABLE "orders" DROP CONSTRAINT "orders_organization_id_fkey";

-- DropForeignKey
ALTER TABLE "orders" DROP CONSTRAINT "orders_referring_clinic_id_fkey";

-- DropIndex
DROP INDEX "idx_orders_status";

-- AlterTable
ALTER TABLE "orders" ALTER COLUMN "updated_at" DROP DEFAULT;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_attorney_partner_id_fkey" FOREIGN KEY ("attorney_partner_id") REFERENCES "partners"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_referring_clinic_id_fkey" FOREIGN KEY ("referring_clinic_id") REFERENCES "clinics"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- RenameIndex
ALTER INDEX "idx_orders_attorney_partner_id" RENAME TO "orders_attorney_partner_id_idx";

-- RenameIndex
ALTER INDEX "idx_orders_deleted_at" RENAME TO "orders_deleted_at_idx";

-- RenameIndex
ALTER INDEX "idx_orders_organization_id" RENAME TO "orders_organization_id_idx";

-- RenameIndex
ALTER INDEX "idx_orders_referring_clinic_id" RENAME TO "orders_referring_clinic_id_idx";
