-- CreateEnum
CREATE TYPE "enum_patients_gender" AS ENUM ('male', 'female', 'others');
CREATE TYPE "enum_cases_lien_status" AS ENUM ('pending', 'satisfied', 'negotiating', 'withdrawn');
CREATE TYPE "enum_cases_lien_type" AS ENUM ('lop', 'medpay', 'lien', 'other');
CREATE TYPE "enum_cases_referral_agreement" AS ENUM ('yes', 'no', 'pending');

-- AlterTable
ALTER TABLE "patients" ALTER COLUMN "gender" TYPE "enum_patients_gender" USING "gender"::"enum_patients_gender";
ALTER TABLE "cases" 
ALTER COLUMN "lien_lop_type" TYPE "enum_cases_lien_type" USING "lien_lop_type"::"enum_cases_lien_type",
ALTER COLUMN "lien_status" TYPE "enum_cases_lien_status" USING "lien_status"::"enum_cases_lien_status",
ALTER COLUMN "referral_agreement" TYPE "enum_cases_referral_agreement" USING "referral_agreement"::"enum_cases_referral_agreement",
ALTER COLUMN "archive_reason" TYPE "enum_cases_archive_reason" USING "archive_reason"::"enum_cases_archive_reason";
