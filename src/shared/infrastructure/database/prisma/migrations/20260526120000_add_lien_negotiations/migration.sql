-- CreateEnum
CREATE TYPE "enum_lien_negotiation_status" AS ENUM ('pending', 'approved');

-- AlterTable
ALTER TABLE "organizations"
    ADD COLUMN "lien_min_settlement_percent" SMALLINT NOT NULL DEFAULT 60;

-- AlterTable
ALTER TABLE "cases"
    ADD COLUMN "expected_settlement_date" DATE;

-- CreateTable
CREATE TABLE "lien_negotiations" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "case_id" INTEGER NOT NULL,
    "status" "enum_lien_negotiation_status" NOT NULL DEFAULT 'pending',
    "original_amount" DECIMAL(12, 2) NOT NULL,
    "proposed_amount" DECIMAL(12, 2),
    "final_amount" DECIMAL(12, 2),
    "notes" TEXT,
    "created_by" INTEGER NOT NULL,
    "approved_by" INTEGER,
    "approved_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "lien_negotiations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "lien_negotiations_case_id_idx" ON "lien_negotiations"("case_id");

-- CreateIndex
CREATE INDEX "lien_negotiations_organization_id_case_id_idx" ON "lien_negotiations"("organization_id", "case_id");

-- CreateIndex
CREATE INDEX "lien_negotiations_status_organization_id_idx" ON "lien_negotiations"("status", "organization_id");

-- CreateIndex
CREATE INDEX "lien_negotiations_created_at_organization_id_idx" ON "lien_negotiations"("created_at", "organization_id");

-- AddForeignKey
ALTER TABLE "lien_negotiations" ADD CONSTRAINT "lien_negotiations_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
