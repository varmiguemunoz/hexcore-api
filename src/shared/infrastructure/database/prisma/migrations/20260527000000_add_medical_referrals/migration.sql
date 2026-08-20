-- CreateEnum
CREATE TYPE "enum_medical_referral_type" AS ENUM ('mri', 'xray', 'physical_therapy', 'ct_scan', 'ultrasound', 'specialist', 'other');

-- CreateEnum
CREATE TYPE "enum_referral_urgency" AS ENUM ('routine', 'urgent', 'stat');

-- CreateEnum
CREATE TYPE "enum_referral_delivery_status" AS ENUM ('pending', 'sent', 'delivered', 'bounced', 'failed');

-- CreateEnum
CREATE TYPE "enum_medical_referral_status" AS ENUM ('draft', 'sent');

-- CreateTable
CREATE TABLE "medical_referrals" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "case_id" INTEGER NOT NULL,
    "patient_id" INTEGER NOT NULL,
    "type" "enum_medical_referral_type" NOT NULL,
    "body_part" VARCHAR(255),
    "icd_codes" TEXT[] NOT NULL DEFAULT '{}',
    "urgency" "enum_referral_urgency" NOT NULL DEFAULT 'routine',
    "clinical_notes" TEXT,
    "receiving_provider_name" VARCHAR(255),
    "receiving_provider_email" VARCHAR(255),
    "receiving_provider_phone" VARCHAR(50),
    "receiving_provider_fax" VARCHAR(50),
    "pdf_case_file_id" INTEGER,
    "status" "enum_medical_referral_status" NOT NULL DEFAULT 'draft',
    "delivery_status" "enum_referral_delivery_status" NOT NULL DEFAULT 'pending',
    "version" SMALLINT NOT NULL DEFAULT 1,
    "sent_at" TIMESTAMPTZ(6),
    "signed_by_user_id" INTEGER,
    "signed_at" TIMESTAMPTZ(6),
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "medical_referrals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "medical_referral_versions" (
    "id" SERIAL NOT NULL,
    "medical_referral_id" INTEGER NOT NULL,
    "version" SMALLINT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "amended_by" INTEGER,
    "reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "medical_referral_versions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "medical_referrals_case_id_idx" ON "medical_referrals"("case_id");

-- CreateIndex
CREATE INDEX "medical_referrals_patient_id_idx" ON "medical_referrals"("patient_id");

-- CreateIndex
CREATE INDEX "medical_referrals_organization_id_idx" ON "medical_referrals"("organization_id");

-- CreateIndex
CREATE INDEX "medical_referrals_organization_id_case_id_idx" ON "medical_referrals"("organization_id", "case_id");

-- CreateIndex
CREATE INDEX "medical_referrals_created_at_organization_id_idx" ON "medical_referrals"("created_at", "organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "medical_referral_versions_medical_referral_id_version_key" ON "medical_referral_versions"("medical_referral_id", "version");

-- CreateIndex
CREATE INDEX "medical_referral_versions_medical_referral_id_idx" ON "medical_referral_versions"("medical_referral_id");

-- AddForeignKey
ALTER TABLE "medical_referrals" ADD CONSTRAINT "medical_referrals_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medical_referrals" ADD CONSTRAINT "medical_referrals_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medical_referrals" ADD CONSTRAINT "medical_referrals_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medical_referrals" ADD CONSTRAINT "medical_referrals_pdf_case_file_id_fkey" FOREIGN KEY ("pdf_case_file_id") REFERENCES "case_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medical_referrals" ADD CONSTRAINT "medical_referrals_signed_by_user_id_fkey" FOREIGN KEY ("signed_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medical_referral_versions" ADD CONSTRAINT "medical_referral_versions_medical_referral_id_fkey" FOREIGN KEY ("medical_referral_id") REFERENCES "medical_referrals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medical_referrals" ADD CONSTRAINT "medical_referrals_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medical_referrals" ADD CONSTRAINT "medical_referrals_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medical_referral_versions" ADD CONSTRAINT "medical_referral_versions_amended_by_fkey" FOREIGN KEY ("amended_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
