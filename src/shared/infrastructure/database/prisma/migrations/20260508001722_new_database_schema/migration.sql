-- CreateEnum
CREATE TYPE "enum_appointments_status" AS ENUM ('scheduled', 'confirmed', 'completed', 'cancelled', 'no_show');

-- CreateEnum
CREATE TYPE "enum_cases_archive_reason" AS ENUM ('settled', 'dismissed', 'transferred', 'completed', 'other', 'bulk_archive');

-- CreateEnum
CREATE TYPE "enum_files_access_level" AS ENUM ('private', 'organization', 'case_team', 'public');

-- CreateEnum
CREATE TYPE "enum_files_category" AS ENUM ('medical_records', 'legal_documents', 'insurance_documents', 'correspondence', 'photos', 'reports', 'contracts', 'identification', 'financial', 'other');

-- CreateEnum
CREATE TYPE "enum_files_entity_type" AS ENUM ('lead', 'case', 'partner', 'clinic', 'user', 'organization');

-- CreateEnum
CREATE TYPE "enum_files_processing_status" AS ENUM ('pending', 'processing', 'completed', 'failed');

-- CreateEnum
CREATE TYPE "enum_files_upload_source" AS ENUM ('web_upload', 'email_attachment', 'api_upload', 'import', 'system');

-- CreateEnum
CREATE TYPE "enum_files_virus_scan_status" AS ENUM ('pending', 'scanning', 'clean', 'infected', 'failed');

-- CreateEnum
CREATE TYPE "enum_billing_interval" AS ENUM ('month', 'year');

-- CreateEnum
CREATE TYPE "enum_users_status" AS ENUM ('pending', 'active', 'disabled', 'locked');

-- CreateEnum
CREATE TYPE "enum_organization_accounts_status" AS ENUM ('provisioned', 'onboarding', 'active', 'suspended', 'deleted');

-- CreateEnum
CREATE TYPE "enum_permissions_risk_level" AS ENUM ('low', 'medium', 'high', 'critical');

-- CreateEnum
CREATE TYPE "enum_org_users_invite_status" AS ENUM ('pending', 'accepted', 'revoked', 'expired');

-- CreateEnum
CREATE TYPE "enum_tasks_status" AS ENUM ('open', 'in_progress', 'completed', 'cancelled');

-- CreateEnum
CREATE TYPE "enum_tasks_priority" AS ENUM ('low', 'medium', 'high');

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "cognito_user_id" VARCHAR(255) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "first_name" VARCHAR(100) NOT NULL,
    "last_name" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(20),
    "title" VARCHAR(100),
    "avatar_s3_key" VARCHAR(500),
    "timezone" VARCHAR(50) NOT NULL DEFAULT 'America/New_York',
    "locale" VARCHAR(10) NOT NULL DEFAULT 'en-US',
    "status" "enum_users_status" NOT NULL DEFAULT 'pending',
    "mfa_enrolled" BOOLEAN NOT NULL DEFAULT false,
    "last_seen_at" TIMESTAMPTZ(6),
    "last_password_changed_at" TIMESTAMPTZ(6),
    "failed_login_attempts" SMALLINT NOT NULL DEFAULT 0,
    "locked_until" TIMESTAMPTZ(6),
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organizations" (
    "id" SERIAL NOT NULL,
    "company_name" TEXT NOT NULL,
    "legal_name" TEXT,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "website" TEXT,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "zip_code" TEXT,
    "tax_id" TEXT,
    "business_type" TEXT NOT NULL DEFAULT 'Medical Services',
    "timezone" TEXT NOT NULL DEFAULT 'America/New_York',
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "owner_id" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "support_email" VARCHAR(255),
    "billing_email" VARCHAR(255),
    "address_line_2" VARCHAR(255),
    "country" VARCHAR(2) NOT NULL DEFAULT 'US',
    "logo_s3_key" VARCHAR(500),
    "primary_color" VARCHAR(7),
    "feature_toggles" JSONB NOT NULL DEFAULT '{}',
    "settings" JSONB NOT NULL DEFAULT '{}',
    "mfa_required" BOOLEAN NOT NULL DEFAULT false,
    "mfa_grace_period_days" SMALLINT NOT NULL DEFAULT 10,
    "deleted_at" TIMESTAMPTZ(6),

    CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" SERIAL NOT NULL,
    "key" VARCHAR(100) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(500),
    "module" VARCHAR(50) NOT NULL,
    "category" VARCHAR(50),
    "risk_level" "enum_permissions_risk_level" NOT NULL DEFAULT 'low',
    "display_order" SMALLINT NOT NULL DEFAULT 0,
    "system_locked" BOOLEAN NOT NULL DEFAULT true,
    "deprecated_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(500),
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "system_locked" BOOLEAN NOT NULL DEFAULT false,
    "priority" SMALLINT,
    "color" VARCHAR(7),
    "created_by" INTEGER NOT NULL,
    "updated_by" INTEGER,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organization_users" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "role_id" INTEGER NOT NULL,
    "invite_status" "enum_org_users_invite_status" NOT NULL DEFAULT 'pending',
    "invited_by" INTEGER,
    "invite_token_hash" VARCHAR(255),
    "permissions_override" JSONB,
    "revoked_at" TIMESTAMPTZ(6),
    "revoked_by" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "organization_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "id" SERIAL NOT NULL,
    "role_id" INTEGER NOT NULL,
    "permission_id" INTEGER NOT NULL,
    "granted_by" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patients" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "first_name" TEXT NOT NULL,
    "middle_name" TEXT,
    "last_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "gender" TEXT,
    "preferred_language" TEXT,
    "preferred_contact" TEXT,
    "marital_status" TEXT,
    "last_4_digits_of_ssn" TEXT,
    "phone" TEXT NOT NULL,
    "date_of_birth" DATE,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "zip_code" TEXT,
    "emergency_contact_name" TEXT,
    "emergency_contact_phone" TEXT,
    "emergency_contact_relation" TEXT,
    "notes" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contacts" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "first_name" TEXT,
    "last_name" TEXT,
    "date_of_birth" TIMESTAMP(3),
    "company_name" TEXT,
    "company_type" TEXT,
    "contact_person_name" TEXT,
    "contact_person_title" TEXT,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "zip_code" TEXT,
    "website" TEXT,
    "specialties" TEXT,
    "practice_areas" TEXT,
    "created_from" TEXT NOT NULL DEFAULT 'manual',
    "source_id" INTEGER,
    "last_activity" TIMESTAMP(3),
    "notes" TEXT,
    "tags" JSONB,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "partners" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "partner_type" VARCHAR(50) NOT NULL,
    "organization_name" VARCHAR(255) NOT NULL,
    "relationship_status" VARCHAR(100) DEFAULT 'Target / Prospect',
    "relationship_owner_id" INTEGER NOT NULL,
    "referral_direction" VARCHAR(100),
    "main_phone" VARCHAR(20) NOT NULL,
    "fax_number" VARCHAR(20),
    "general_email" VARCHAR(255),
    "website_url" VARCHAR(255),
    "address_line_1" VARCHAR(255),
    "address_line_2" VARCHAR(255),
    "city" VARCHAR(100),
    "state" VARCHAR(50),
    "zip_code" VARCHAR(20),
    "onboarding_date" TIMESTAMPTZ(6),
    "last_interaction_date" TIMESTAMPTZ(6),
    "internal_notes" TEXT,
    "created_by" INTEGER NOT NULL,
    "updated_by" INTEGER,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "partners_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinics" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "provider_name" VARCHAR(255),
    "hours" VARCHAR(100),
    "phone" VARCHAR(20),
    "email" VARCHAR(255),
    "note" TEXT,
    "location_name" VARCHAR(255) NOT NULL,
    "location_type" VARCHAR(100) NOT NULL,
    "address1" VARCHAR(255) NOT NULL,
    "address2" VARCHAR(255),
    "city" VARCHAR(100) NOT NULL,
    "state" VARCHAR(100) NOT NULL,
    "zip" VARCHAR(20) NOT NULL,
    "country" VARCHAR(2) DEFAULT 'US',
    "created_by" INTEGER NOT NULL,
    "updated_by" INTEGER,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "clinics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sch_clinic_locations" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "address" VARCHAR(500) NOT NULL,
    "phone" VARCHAR(20),
    "email" VARCHAR(255),
    "business_hours" JSONB NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),
    "created_by" INTEGER NOT NULL,
    "updated_by" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "sch_clinic_locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sch_providers" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(20),
    "email" VARCHAR(255),
    "role" VARCHAR(100) NOT NULL,
    "specialty" VARCHAR(255),
    "business_hours" JSONB NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),
    "created_by" INTEGER NOT NULL,
    "updated_by" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "sch_providers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sch_appointment_types" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "duration" INTEGER NOT NULL,
    "color" VARCHAR(7) NOT NULL DEFAULT '#4ECDC4',
    "description" TEXT,
    "deleted_at" TIMESTAMPTZ(6),
    "created_by" INTEGER NOT NULL,
    "updated_by" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "sch_appointment_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_statuses" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "color" VARCHAR(7) NOT NULL DEFAULT '#6B7280',
    "display_order" SMALLINT NOT NULL DEFAULT 0,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "lead_statuses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_marketing_channels" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "display_order" SMALLINT NOT NULL DEFAULT 0,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_marketing_channels_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_statuses" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "color" VARCHAR(7) NOT NULL DEFAULT '#6B7280',
    "display_order" SMALLINT NOT NULL DEFAULT 0,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "case_statuses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "referral_sources" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "triggers_field" VARCHAR(50),
    "display_order" SMALLINT NOT NULL DEFAULT 0,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "referral_sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscription_plans" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "stripe_price_id" VARCHAR(255) NOT NULL,
    "monthly_price_cents" INTEGER NOT NULL,
    "billing_interval" "enum_billing_interval" NOT NULL DEFAULT 'month',
    "max_users" INTEGER,
    "max_locations" INTEGER,
    "max_automations" INTEGER,
    "max_integrations" INTEGER,
    "attorney_portal" BOOLEAN NOT NULL DEFAULT false,
    "api_access" BOOLEAN NOT NULL DEFAULT false,
    "audit_log" BOOLEAN NOT NULL DEFAULT false,
    "e_signature" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "subscription_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organization_accounts" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "account_status" "enum_organization_accounts_status" NOT NULL DEFAULT 'provisioned',
    "suspended_at" TIMESTAMPTZ(6),
    "suspension_reason" VARCHAR(255),
    "baa_signed_at" TIMESTAMPTZ(6),
    "baa_signed_by" INTEGER,
    "baa_version" VARCHAR(20),
    "provisioned_at" TIMESTAMPTZ(6),
    "provisioned_by" INTEGER,
    "onboarding_completed_at" TIMESTAMPTZ(6),
    "signup_source" VARCHAR(50),
    "sales_owner_id" INTEGER,
    "internal_notes" TEXT,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "organization_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organization_subscriptions" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "plan_id" INTEGER NOT NULL,
    "stripe_customer_id" VARCHAR(255),
    "stripe_subscription_id" VARCHAR(255),
    "status" VARCHAR(20) NOT NULL DEFAULT 'trialing',
    "current_period_start" TIMESTAMPTZ(6),
    "current_period_end" TIMESTAMPTZ(6),
    "trial_ends_at" TIMESTAMPTZ(6),
    "cancelled_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "organization_subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "partner_contact_roles" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "display_order" SMALLINT NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "partner_contact_roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "partner_contacts" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "partner_id" INTEGER NOT NULL,
    "role_id" INTEGER,
    "first_name" VARCHAR(100) NOT NULL,
    "last_name" VARCHAR(100) NOT NULL,
    "direct_phone" VARCHAR(20),
    "direct_email" VARCHAR(255),
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "partner_contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "practice_areas" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "display_order" SMALLINT NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "practice_areas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "partner_practice_areas" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "partner_id" INTEGER NOT NULL,
    "practice_area_id" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "partner_practice_areas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "medical_practice_areas" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "display_order" SMALLINT NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "medical_practice_areas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinic_medical_practice_areas" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "clinic_id" INTEGER NOT NULL,
    "medical_practice_area_id" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "clinic_medical_practice_areas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "injury_types" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "display_order" SMALLINT NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "injury_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sch_provider_locations" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "provider_id" INTEGER NOT NULL,
    "clinic_location_id" INTEGER NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sch_provider_locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_file_categories" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "case_file_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leads" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "patient_id" INTEGER NOT NULL,
    "status_id" INTEGER NOT NULL,
    "source_id" INTEGER,
    "marketing_channel_id" INTEGER,
    "referral_partner_id" INTEGER,
    "attorney_partner_id" INTEGER,
    "assigned_intake_coordinator_id" INTEGER,
    "priority" VARCHAR(10) NOT NULL DEFAULT 'medium',
    "incident_description" TEXT,
    "case_type" VARCHAR(100),
    "date_of_incident" DATE,
    "legal_representation_status" TEXT,
    "estimated_value" DECIMAL(10,2),
    "notes" TEXT,
    "converted_at" TIMESTAMPTZ(6),
    "converted_by" INTEGER,
    "converted_to_case_id" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "last_contacted_at" TIMESTAMPTZ(6),
    "next_follow_up_at" TIMESTAMPTZ(6),
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cases" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "case_number" VARCHAR(50) NOT NULL,
    "patient_id" INTEGER NOT NULL,
    "original_lead_id" INTEGER,
    "status_id" INTEGER NOT NULL,
    "case_description" VARCHAR(2000) NOT NULL,
    "case_type" VARCHAR(100),
    "incident_date" DATE NOT NULL,
    "incident_description" TEXT,
    "incident_location" TEXT,
    "assigned_to_id" INTEGER,
    "referral_source_id" INTEGER,
    "referral_partner_id" INTEGER,
    "referred_out" BOOLEAN NOT NULL DEFAULT false,
    "referred_out_partner_id" INTEGER,
    "referred_out_status" VARCHAR(50),
    "referred_out_at" TIMESTAMPTZ(6),
    "converted_from_lead_at" TIMESTAMPTZ(6),
    "total_amount_billed" DECIMAL(12,2),
    "amount_agreed" DECIMAL(12,2),
    "amount_paid" DECIMAL(12,2),
    "outstanding_balance" DECIMAL(12,2),
    "settlement_date" DATE,
    "total_number_of_visits" INTEGER,
    "first_medical_visit" DATE,
    "last_medical_visit" DATE,
    "lien_lop_type" VARCHAR(100),
    "lien_status" VARCHAR(100),
    "legal_notes" TEXT,
    "archived_at" TIMESTAMPTZ(6),
    "archive_reason" "enum_cases_archive_reason",
    "archive_notes" TEXT,
    "archived_by" INTEGER,
    "notes" TEXT,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "cases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointments" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "patient_id" INTEGER NOT NULL,
    "case_id" INTEGER,
    "lead_id" INTEGER,
    "provider_id" INTEGER NOT NULL,
    "clinic_location_id" INTEGER,
    "appointment_type_id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "appointment_date" DATE,
    "start_time" TIMESTAMPTZ(6) NOT NULL,
    "end_time" TIMESTAMPTZ(6) NOT NULL,
    "duration_minutes" INTEGER NOT NULL,
    "status" "enum_appointments_status" NOT NULL DEFAULT 'scheduled',
    "notes" TEXT,
    "internal_notes" TEXT,
    "color" TEXT,
    "cancelled_at" TIMESTAMPTZ(6),
    "cancelled_by" INTEGER,
    "cancellation_reason" VARCHAR(500),
    "deleted_at" TIMESTAMPTZ(6),
    "created_by" INTEGER NOT NULL,
    "updated_by" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "appointments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "files" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "entity_type" "enum_files_entity_type" NOT NULL,
    "entity_id" INTEGER NOT NULL,
    "file_name" TEXT NOT NULL,
    "file_display_name" TEXT,
    "s3_key" VARCHAR(500) NOT NULL,
    "file_size" BIGINT NOT NULL,
    "file_type" TEXT NOT NULL,
    "file_extension" TEXT NOT NULL,
    "category" "enum_files_category" NOT NULL DEFAULT 'other',
    "subcategory" TEXT,
    "tags" JSONB,
    "uploaded_by" INTEGER NOT NULL,
    "upload_source" "enum_files_upload_source" NOT NULL DEFAULT 'web_upload',
    "is_public" BOOLEAN NOT NULL DEFAULT false,
    "access_level" "enum_files_access_level" NOT NULL DEFAULT 'organization',
    "is_processed" BOOLEAN NOT NULL DEFAULT false,
    "processing_status" "enum_files_processing_status" NOT NULL DEFAULT 'pending',
    "processing_error" TEXT,
    "virus_scan_status" "enum_files_virus_scan_status" NOT NULL DEFAULT 'pending',
    "virus_scan_result" TEXT,
    "has_text_content" BOOLEAN NOT NULL DEFAULT false,
    "text_content" TEXT,
    "has_thumbnail" BOOLEAN NOT NULL DEFAULT false,
    "thumbnail_path" TEXT,
    "has_preview" BOOLEAN NOT NULL DEFAULT false,
    "preview_path" TEXT,
    "description" TEXT,
    "metadata" JSONB,
    "version" INTEGER NOT NULL DEFAULT 1,
    "parent_file_id" INTEGER,
    "download_count" INTEGER NOT NULL DEFAULT 0,
    "last_downloaded_at" TIMESTAMP(3),
    "last_downloaded_by" INTEGER,
    "expires_at" TIMESTAMP(3),
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activities" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "entity_type" VARCHAR(50) NOT NULL,
    "entity_id" INTEGER NOT NULL,
    "action" VARCHAR(50) NOT NULL,
    "user_id" INTEGER,
    "description" VARCHAR(500),
    "changes" JSONB,
    "metadata" JSONB,
    "occurred_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" BIGSERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "type" VARCHAR(50) NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "body" TEXT NOT NULL,
    "entity_type" VARCHAR(50),
    "entity_id" INTEGER,
    "actor_user_id" INTEGER,
    "action_url" VARCHAR(500),
    "metadata" JSONB,
    "expires_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_deliveries" (
    "id" BIGSERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "notification_id" BIGINT NOT NULL,
    "user_id" INTEGER NOT NULL,
    "channel" VARCHAR(20) NOT NULL,
    "delivery_status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "retry_count" SMALLINT NOT NULL DEFAULT 0,
    "read_at" TIMESTAMPTZ(6),
    "clicked_at" TIMESTAMPTZ(6),
    "dismissed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_deliveries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_treatments" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "case_id" INTEGER NOT NULL,
    "patient_id" INTEGER NOT NULL,
    "treatment_type" VARCHAR(255) NOT NULL,
    "is_still_treating" VARCHAR(50) NOT NULL DEFAULT 'Unknown',
    "have_all_records" VARCHAR(50) NOT NULL DEFAULT 'Unknown',
    "received_billing" VARCHAR(50) NOT NULL DEFAULT 'Unknown',
    "treatment_start_date" TIMESTAMPTZ(6) NOT NULL,
    "total_bill" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "total_balance" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "attachment" JSONB,
    "medical_provider_partner_id" INTEGER,
    "medical_provider_clinic_id" INTEGER,
    "created_by" INTEGER NOT NULL,
    "updated_by" INTEGER,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "case_treatments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_sequences" (
    "organization_id" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "last_sequence" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "case_sequences_pkey" PRIMARY KEY ("organization_id","year")
);

-- CreateTable
CREATE TABLE "tasks" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "assigned_to_id" INTEGER NOT NULL,
    "status" "enum_tasks_status" NOT NULL DEFAULT 'open',
    "priority" "enum_tasks_priority",
    "due_date" DATE,
    "completed_at" TIMESTAMPTZ(6),
    "completed_by" INTEGER,
    "case_id" INTEGER,
    "patient_id" INTEGER,
    "lead_id" INTEGER,
    "created_by" INTEGER,
    "deleted_at" TIMESTAMPTZ(6),
    "deleted_by" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_injury_types" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "case_id" INTEGER NOT NULL,
    "injury_type_id" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "case_injury_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_treatment_diagnoses" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "case_treatment_id" INTEGER NOT NULL,
    "dx_date" DATE,
    "dx_code" VARCHAR(20),
    "dx_description" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "case_treatment_diagnoses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_files" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "case_id" INTEGER NOT NULL,
    "category_id" INTEGER,
    "document_name" VARCHAR(255) NOT NULL,
    "original_filename" VARCHAR(500) NOT NULL,
    "mime_type" VARCHAR(100) NOT NULL,
    "file_size_bytes" BIGINT,
    "s3_bucket" VARCHAR(255),
    "s3_key" VARCHAR(500) NOT NULL,
    "uploaded_by" INTEGER,
    "download_count" INTEGER NOT NULL DEFAULT 0,
    "deleted_at" TIMESTAMPTZ(6),
    "deleted_by" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "case_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_file_access_log" (
    "id" BIGSERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "case_file_id" INTEGER NOT NULL,
    "user_id" INTEGER,
    "action" VARCHAR(20) NOT NULL,
    "ip_address" VARCHAR(45),
    "user_agent" TEXT,
    "occurred_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "case_file_access_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_cognito_user_id_key" ON "users"("cognito_user_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_key_key" ON "permissions"("key");

-- CreateIndex
CREATE INDEX "roles_organization_id_idx" ON "roles"("organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "roles_organization_id_name_key" ON "roles"("organization_id", "name");

-- CreateIndex
CREATE INDEX "organization_users_organization_id_idx" ON "organization_users"("organization_id");

-- CreateIndex
CREATE INDEX "organization_users_user_id_idx" ON "organization_users"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "organization_users_organization_id_user_id_key" ON "organization_users"("organization_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "role_permissions_role_id_permission_id_key" ON "role_permissions"("role_id", "permission_id");

-- CreateIndex
CREATE INDEX "patients_organization_id_idx" ON "patients"("organization_id");

-- CreateIndex
CREATE INDEX "patients_email_organization_id_idx" ON "patients"("email", "organization_id");

-- CreateIndex
CREATE INDEX "patients_phone_organization_id_idx" ON "patients"("phone", "organization_id");

-- CreateIndex
CREATE INDEX "patients_first_name_middle_name_last_name_organization_id_idx" ON "patients"("first_name", "middle_name", "last_name", "organization_id");

-- CreateIndex
CREATE INDEX "contacts_organization_id_idx" ON "contacts"("organization_id");

-- CreateIndex
CREATE INDEX "contacts_type_organization_id_idx" ON "contacts"("type", "organization_id");

-- CreateIndex
CREATE INDEX "contacts_email_organization_id_idx" ON "contacts"("email", "organization_id");

-- CreateIndex
CREATE INDEX "contacts_phone_organization_id_idx" ON "contacts"("phone", "organization_id");

-- CreateIndex
CREATE INDEX "contacts_company_name_organization_id_idx" ON "contacts"("company_name", "organization_id");

-- CreateIndex
CREATE INDEX "contacts_first_name_last_name_organization_id_idx" ON "contacts"("first_name", "last_name", "organization_id");

-- CreateIndex
CREATE INDEX "contacts_created_from_source_id_idx" ON "contacts"("created_from", "source_id");

-- CreateIndex
CREATE INDEX "partners_organization_id_idx" ON "partners"("organization_id");

-- CreateIndex
CREATE INDEX "partners_partner_type_organization_id_idx" ON "partners"("partner_type", "organization_id");

-- CreateIndex
CREATE INDEX "partners_organization_name_organization_id_idx" ON "partners"("organization_name", "organization_id");

-- CreateIndex
CREATE INDEX "clinics_organization_id_idx" ON "clinics"("organization_id");

-- CreateIndex
CREATE INDEX "clinics_location_name_organization_id_idx" ON "clinics"("location_name", "organization_id");

-- CreateIndex
CREATE INDEX "clinics_provider_name_organization_id_idx" ON "clinics"("provider_name", "organization_id");

-- CreateIndex
CREATE INDEX "sch_clinic_locations_organization_id_idx" ON "sch_clinic_locations"("organization_id");

-- CreateIndex
CREATE INDEX "sch_clinic_locations_name_organization_id_idx" ON "sch_clinic_locations"("name", "organization_id");

-- CreateIndex
CREATE INDEX "sch_providers_organization_id_idx" ON "sch_providers"("organization_id");

-- CreateIndex
CREATE INDEX "sch_providers_name_organization_id_idx" ON "sch_providers"("name", "organization_id");

-- CreateIndex
CREATE INDEX "sch_appointment_types_organization_id_idx" ON "sch_appointment_types"("organization_id");

-- CreateIndex
CREATE INDEX "sch_appointment_types_name_organization_id_idx" ON "sch_appointment_types"("name", "organization_id");

-- CreateIndex
CREATE INDEX "lead_statuses_organization_id_idx" ON "lead_statuses"("organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "lead_statuses_organization_id_code_key" ON "lead_statuses"("organization_id", "code");

-- CreateIndex
CREATE INDEX "lead_marketing_channels_organization_id_idx" ON "lead_marketing_channels"("organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "lead_marketing_channels_organization_id_code_key" ON "lead_marketing_channels"("organization_id", "code");

-- CreateIndex
CREATE INDEX "case_statuses_organization_id_idx" ON "case_statuses"("organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "case_statuses_organization_id_code_key" ON "case_statuses"("organization_id", "code");

-- CreateIndex
CREATE INDEX "referral_sources_organization_id_idx" ON "referral_sources"("organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "referral_sources_organization_id_code_key" ON "referral_sources"("organization_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_plans_code_key" ON "subscription_plans"("code");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_plans_stripe_price_id_key" ON "subscription_plans"("stripe_price_id");

-- CreateIndex
CREATE UNIQUE INDEX "organization_accounts_organization_id_key" ON "organization_accounts"("organization_id");

-- CreateIndex
CREATE INDEX "organization_accounts_account_status_idx" ON "organization_accounts"("account_status");

-- CreateIndex
CREATE UNIQUE INDEX "organization_subscriptions_organization_id_key" ON "organization_subscriptions"("organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "partner_contact_roles_code_key" ON "partner_contact_roles"("code");

-- CreateIndex
CREATE INDEX "partner_contacts_partner_id_idx" ON "partner_contacts"("partner_id");

-- CreateIndex
CREATE INDEX "partner_contacts_organization_id_idx" ON "partner_contacts"("organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "practice_areas_code_key" ON "practice_areas"("code");

-- CreateIndex
CREATE UNIQUE INDEX "partner_practice_areas_partner_id_practice_area_id_key" ON "partner_practice_areas"("partner_id", "practice_area_id");

-- CreateIndex
CREATE UNIQUE INDEX "medical_practice_areas_code_key" ON "medical_practice_areas"("code");

-- CreateIndex
CREATE UNIQUE INDEX "clinic_medical_practice_areas_clinic_id_medical_practice_ar_key" ON "clinic_medical_practice_areas"("clinic_id", "medical_practice_area_id");

-- CreateIndex
CREATE UNIQUE INDEX "injury_types_code_key" ON "injury_types"("code");

-- CreateIndex
CREATE INDEX "sch_provider_locations_organization_id_idx" ON "sch_provider_locations"("organization_id");

-- CreateIndex
CREATE INDEX "sch_provider_locations_provider_id_idx" ON "sch_provider_locations"("provider_id");

-- CreateIndex
CREATE UNIQUE INDEX "sch_provider_locations_provider_id_clinic_location_id_key" ON "sch_provider_locations"("provider_id", "clinic_location_id");

-- CreateIndex
CREATE INDEX "case_file_categories_organization_id_idx" ON "case_file_categories"("organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "case_file_categories_organization_id_code_key" ON "case_file_categories"("organization_id", "code");

-- CreateIndex
CREATE INDEX "leads_organization_id_idx" ON "leads"("organization_id");

-- CreateIndex
CREATE INDEX "leads_patient_id_idx" ON "leads"("patient_id");

-- CreateIndex
CREATE INDEX "leads_status_id_organization_id_idx" ON "leads"("status_id", "organization_id");

-- CreateIndex
CREATE INDEX "leads_source_id_organization_id_idx" ON "leads"("source_id", "organization_id");

-- CreateIndex
CREATE INDEX "leads_referral_partner_id_organization_id_idx" ON "leads"("referral_partner_id", "organization_id");

-- CreateIndex
CREATE INDEX "leads_assigned_intake_coordinator_id_organization_id_idx" ON "leads"("assigned_intake_coordinator_id", "organization_id");

-- CreateIndex
CREATE INDEX "leads_created_by_organization_id_idx" ON "leads"("created_by", "organization_id");

-- CreateIndex
CREATE INDEX "leads_created_at_organization_id_idx" ON "leads"("created_at", "organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "cases_case_number_key" ON "cases"("case_number");

-- CreateIndex
CREATE INDEX "cases_organization_id_idx" ON "cases"("organization_id");

-- CreateIndex
CREATE INDEX "cases_patient_id_idx" ON "cases"("patient_id");

-- CreateIndex
CREATE INDEX "cases_original_lead_id_idx" ON "cases"("original_lead_id");

-- CreateIndex
CREATE INDEX "cases_status_id_organization_id_idx" ON "cases"("status_id", "organization_id");

-- CreateIndex
CREATE INDEX "cases_assigned_to_id_organization_id_idx" ON "cases"("assigned_to_id", "organization_id");

-- CreateIndex
CREATE INDEX "cases_incident_date_organization_id_idx" ON "cases"("incident_date", "organization_id");

-- CreateIndex
CREATE INDEX "cases_created_at_organization_id_idx" ON "cases"("created_at", "organization_id");

-- CreateIndex
CREATE INDEX "cases_archived_at_organization_id_idx" ON "cases"("archived_at", "organization_id");

-- CreateIndex
CREATE INDEX "appointments_organization_id_appointment_date_idx" ON "appointments"("organization_id", "appointment_date");

-- CreateIndex
CREATE INDEX "appointments_provider_id_appointment_date_idx" ON "appointments"("provider_id", "appointment_date");

-- CreateIndex
CREATE INDEX "appointments_clinic_location_id_idx" ON "appointments"("clinic_location_id");

-- CreateIndex
CREATE INDEX "appointments_appointment_type_id_idx" ON "appointments"("appointment_type_id");

-- CreateIndex
CREATE INDEX "appointments_patient_id_idx" ON "appointments"("patient_id");

-- CreateIndex
CREATE INDEX "appointments_case_id_idx" ON "appointments"("case_id");

-- CreateIndex
CREATE INDEX "appointments_lead_id_idx" ON "appointments"("lead_id");

-- CreateIndex
CREATE INDEX "appointments_status_organization_id_idx" ON "appointments"("status", "organization_id");

-- CreateIndex
CREATE INDEX "appointments_created_at_organization_id_idx" ON "appointments"("created_at", "organization_id");

-- CreateIndex
CREATE INDEX "files_organization_id_idx" ON "files"("organization_id");

-- CreateIndex
CREATE INDEX "files_entity_type_entity_id_idx" ON "files"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "files_uploaded_by_organization_id_idx" ON "files"("uploaded_by", "organization_id");

-- CreateIndex
CREATE INDEX "files_category_organization_id_idx" ON "files"("category", "organization_id");

-- CreateIndex
CREATE INDEX "files_file_type_organization_id_idx" ON "files"("file_type", "organization_id");

-- CreateIndex
CREATE INDEX "files_created_at_organization_id_idx" ON "files"("created_at", "organization_id");

-- CreateIndex
CREATE INDEX "files_virus_scan_status_idx" ON "files"("virus_scan_status");

-- CreateIndex
CREATE INDEX "files_processing_status_idx" ON "files"("processing_status");

-- CreateIndex
CREATE INDEX "files_expires_at_idx" ON "files"("expires_at");

-- CreateIndex
CREATE INDEX "files_parent_file_id_idx" ON "files"("parent_file_id");

-- CreateIndex
CREATE INDEX "activities_organization_id_entity_type_entity_id_idx" ON "activities"("organization_id", "entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "activities_organization_id_occurred_at_idx" ON "activities"("organization_id", "occurred_at" DESC);

-- CreateIndex
CREATE INDEX "activities_user_id_organization_id_idx" ON "activities"("user_id", "organization_id");

-- CreateIndex
CREATE INDEX "notifications_organization_id_created_at_idx" ON "notifications"("organization_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "notifications_entity_type_entity_id_idx" ON "notifications"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "notification_deliveries_user_id_organization_id_idx" ON "notification_deliveries"("user_id", "organization_id");

-- CreateIndex
CREATE INDEX "notification_deliveries_notification_id_idx" ON "notification_deliveries"("notification_id");

-- CreateIndex
CREATE INDEX "case_treatments_case_id_idx" ON "case_treatments"("case_id");

-- CreateIndex
CREATE INDEX "case_treatments_patient_id_idx" ON "case_treatments"("patient_id");

-- CreateIndex
CREATE INDEX "case_treatments_organization_id_idx" ON "case_treatments"("organization_id");

-- CreateIndex
CREATE INDEX "case_sequences_organization_id_year_idx" ON "case_sequences"("organization_id", "year");

-- CreateIndex
CREATE INDEX "tasks_organization_id_status_idx" ON "tasks"("organization_id", "status");

-- CreateIndex
CREATE INDEX "tasks_assigned_to_id_organization_id_idx" ON "tasks"("assigned_to_id", "organization_id");

-- CreateIndex
CREATE INDEX "tasks_case_id_idx" ON "tasks"("case_id");

-- CreateIndex
CREATE INDEX "tasks_due_date_organization_id_idx" ON "tasks"("due_date", "organization_id");

-- CreateIndex
CREATE UNIQUE INDEX "case_injury_types_case_id_injury_type_id_key" ON "case_injury_types"("case_id", "injury_type_id");

-- CreateIndex
CREATE INDEX "case_treatment_diagnoses_case_treatment_id_idx" ON "case_treatment_diagnoses"("case_treatment_id");

-- CreateIndex
CREATE INDEX "case_files_case_id_idx" ON "case_files"("case_id");

-- CreateIndex
CREATE INDEX "case_files_organization_id_idx" ON "case_files"("organization_id");

-- CreateIndex
CREATE INDEX "case_file_access_log_case_file_id_occurred_at_idx" ON "case_file_access_log"("case_file_id", "occurred_at" DESC);

-- AddForeignKey
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "roles" ADD CONSTRAINT "roles_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_users" ADD CONSTRAINT "organization_users_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_users" ADD CONSTRAINT "organization_users_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_users" ADD CONSTRAINT "organization_users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_users" ADD CONSTRAINT "organization_users_revoked_by_fkey" FOREIGN KEY ("revoked_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_granted_by_fkey" FOREIGN KEY ("granted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "patients" ADD CONSTRAINT "patients_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contacts" ADD CONSTRAINT "contacts_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "partners" ADD CONSTRAINT "partners_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "partners" ADD CONSTRAINT "partners_relationship_owner_id_fkey" FOREIGN KEY ("relationship_owner_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinics" ADD CONSTRAINT "clinics_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sch_clinic_locations" ADD CONSTRAINT "sch_clinic_locations_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sch_clinic_locations" ADD CONSTRAINT "sch_clinic_locations_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sch_clinic_locations" ADD CONSTRAINT "sch_clinic_locations_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sch_providers" ADD CONSTRAINT "sch_providers_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sch_providers" ADD CONSTRAINT "sch_providers_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sch_providers" ADD CONSTRAINT "sch_providers_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sch_appointment_types" ADD CONSTRAINT "sch_appointment_types_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sch_appointment_types" ADD CONSTRAINT "sch_appointment_types_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sch_appointment_types" ADD CONSTRAINT "sch_appointment_types_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_statuses" ADD CONSTRAINT "lead_statuses_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_marketing_channels" ADD CONSTRAINT "lead_marketing_channels_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_statuses" ADD CONSTRAINT "case_statuses_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "referral_sources" ADD CONSTRAINT "referral_sources_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_accounts" ADD CONSTRAINT "organization_accounts_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_accounts" ADD CONSTRAINT "organization_accounts_baa_signed_by_fkey" FOREIGN KEY ("baa_signed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_accounts" ADD CONSTRAINT "organization_accounts_provisioned_by_fkey" FOREIGN KEY ("provisioned_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_accounts" ADD CONSTRAINT "organization_accounts_sales_owner_id_fkey" FOREIGN KEY ("sales_owner_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_subscriptions" ADD CONSTRAINT "organization_subscriptions_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organization_subscriptions" ADD CONSTRAINT "organization_subscriptions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "subscription_plans"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "partner_contacts" ADD CONSTRAINT "partner_contacts_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "partner_contacts" ADD CONSTRAINT "partner_contacts_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "partners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "partner_contacts" ADD CONSTRAINT "partner_contacts_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "partner_contact_roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "partner_practice_areas" ADD CONSTRAINT "partner_practice_areas_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "partner_practice_areas" ADD CONSTRAINT "partner_practice_areas_partner_id_fkey" FOREIGN KEY ("partner_id") REFERENCES "partners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "partner_practice_areas" ADD CONSTRAINT "partner_practice_areas_practice_area_id_fkey" FOREIGN KEY ("practice_area_id") REFERENCES "practice_areas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_medical_practice_areas" ADD CONSTRAINT "clinic_medical_practice_areas_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_medical_practice_areas" ADD CONSTRAINT "clinic_medical_practice_areas_clinic_id_fkey" FOREIGN KEY ("clinic_id") REFERENCES "clinics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinic_medical_practice_areas" ADD CONSTRAINT "clinic_medical_practice_areas_medical_practice_area_id_fkey" FOREIGN KEY ("medical_practice_area_id") REFERENCES "medical_practice_areas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sch_provider_locations" ADD CONSTRAINT "sch_provider_locations_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sch_provider_locations" ADD CONSTRAINT "sch_provider_locations_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "sch_providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sch_provider_locations" ADD CONSTRAINT "sch_provider_locations_clinic_location_id_fkey" FOREIGN KEY ("clinic_location_id") REFERENCES "sch_clinic_locations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_file_categories" ADD CONSTRAINT "case_file_categories_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "lead_statuses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "referral_sources"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_marketing_channel_id_fkey" FOREIGN KEY ("marketing_channel_id") REFERENCES "lead_marketing_channels"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_referral_partner_id_fkey" FOREIGN KEY ("referral_partner_id") REFERENCES "partners"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_attorney_partner_id_fkey" FOREIGN KEY ("attorney_partner_id") REFERENCES "partners"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_assigned_intake_coordinator_id_fkey" FOREIGN KEY ("assigned_intake_coordinator_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_converted_by_fkey" FOREIGN KEY ("converted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_converted_to_case_id_fkey" FOREIGN KEY ("converted_to_case_id") REFERENCES "cases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_original_lead_id_fkey" FOREIGN KEY ("original_lead_id") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "case_statuses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_archived_by_fkey" FOREIGN KEY ("archived_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_referral_source_id_fkey" FOREIGN KEY ("referral_source_id") REFERENCES "referral_sources"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_referral_partner_id_fkey" FOREIGN KEY ("referral_partner_id") REFERENCES "partners"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_referred_out_partner_id_fkey" FOREIGN KEY ("referred_out_partner_id") REFERENCES "partners"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "sch_providers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_clinic_location_id_fkey" FOREIGN KEY ("clinic_location_id") REFERENCES "sch_clinic_locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_appointment_type_id_fkey" FOREIGN KEY ("appointment_type_id") REFERENCES "sch_appointment_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "files" ADD CONSTRAINT "files_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "files" ADD CONSTRAINT "files_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "files" ADD CONSTRAINT "files_parent_file_id_fkey" FOREIGN KEY ("parent_file_id") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "files" ADD CONSTRAINT "files_last_downloaded_by_fkey" FOREIGN KEY ("last_downloaded_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activities" ADD CONSTRAINT "activities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_deliveries" ADD CONSTRAINT "notification_deliveries_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_deliveries" ADD CONSTRAINT "notification_deliveries_notification_id_fkey" FOREIGN KEY ("notification_id") REFERENCES "notifications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_deliveries" ADD CONSTRAINT "notification_deliveries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_treatments" ADD CONSTRAINT "case_treatments_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_treatments" ADD CONSTRAINT "case_treatments_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_treatments" ADD CONSTRAINT "case_treatments_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_treatments" ADD CONSTRAINT "case_treatments_medical_provider_partner_id_fkey" FOREIGN KEY ("medical_provider_partner_id") REFERENCES "partners"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_treatments" ADD CONSTRAINT "case_treatments_medical_provider_clinic_id_fkey" FOREIGN KEY ("medical_provider_clinic_id") REFERENCES "clinics"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_sequences" ADD CONSTRAINT "case_sequences_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_completed_by_fkey" FOREIGN KEY ("completed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_injury_types" ADD CONSTRAINT "case_injury_types_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_injury_types" ADD CONSTRAINT "case_injury_types_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_injury_types" ADD CONSTRAINT "case_injury_types_injury_type_id_fkey" FOREIGN KEY ("injury_type_id") REFERENCES "injury_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_treatment_diagnoses" ADD CONSTRAINT "case_treatment_diagnoses_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_treatment_diagnoses" ADD CONSTRAINT "case_treatment_diagnoses_case_treatment_id_fkey" FOREIGN KEY ("case_treatment_id") REFERENCES "case_treatments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_files" ADD CONSTRAINT "case_files_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_files" ADD CONSTRAINT "case_files_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_files" ADD CONSTRAINT "case_files_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "case_file_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_files" ADD CONSTRAINT "case_files_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_files" ADD CONSTRAINT "case_files_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_file_access_log" ADD CONSTRAINT "case_file_access_log_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_file_access_log" ADD CONSTRAINT "case_file_access_log_case_file_id_fkey" FOREIGN KEY ("case_file_id") REFERENCES "case_files"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_file_access_log" ADD CONSTRAINT "case_file_access_log_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
