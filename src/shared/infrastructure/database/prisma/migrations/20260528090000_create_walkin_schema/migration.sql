-- Create the base walk-in schema expected by later walk-in migrations.
-- This migration intentionally runs before 20260528100000_strict_walkin_devices_schema,
-- which assumes walkin_devices already exists.

-- CreateEnum
DO $$
BEGIN
    CREATE TYPE "enum_walkin_queue_status" AS ENUM ('waiting', 'in_service', 'completed', 'cancelled', 'no_show');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- Keep existing enum types compatible when this migration is applied to an
-- environment that already has the type but missed one or more values.
ALTER TYPE "enum_walkin_queue_status" ADD VALUE IF NOT EXISTS 'waiting';
ALTER TYPE "enum_walkin_queue_status" ADD VALUE IF NOT EXISTS 'in_service';
ALTER TYPE "enum_walkin_queue_status" ADD VALUE IF NOT EXISTS 'completed';
ALTER TYPE "enum_walkin_queue_status" ADD VALUE IF NOT EXISTS 'cancelled';
ALTER TYPE "enum_walkin_queue_status" ADD VALUE IF NOT EXISTS 'no_show';

-- CreateTable
CREATE TABLE IF NOT EXISTS "walkin_queue" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "clinic_location_id" INTEGER NOT NULL,
    "provider_id" INTEGER,
    "patient_id" INTEGER,
    "lead_id" INTEGER,
    "guest_first_name" VARCHAR(100),
    "guest_last_name" VARCHAR(100),
    "guest_phone" VARCHAR(20),
    "status" "enum_walkin_queue_status" NOT NULL DEFAULT 'waiting',
    "check_in_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "called_at" TIMESTAMPTZ(6),
    "service_started_at" TIMESTAMPTZ(6),
    "completed_at" TIMESTAMPTZ(6),
    "cancelled_at" TIMESTAMPTZ(6),
    "cancellation_reason" VARCHAR(255),
    "resulting_appointment_id" INTEGER,
    "reason_for_visit" TEXT,
    "check_in_source" VARCHAR(20) NOT NULL DEFAULT 'ipad',
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "walkin_queue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "walkin_devices" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "clinic_location_id" INTEGER NOT NULL,
    "token_hash" VARCHAR(255) NOT NULL,
    "label" VARCHAR(100),
    "last_seen_at" TIMESTAMPTZ(6),
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "walkin_devices_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "walkin_queue_resulting_appointment_id_key" ON "walkin_queue"("resulting_appointment_id");
CREATE INDEX IF NOT EXISTS "walkin_queue_organization_id_clinic_location_id_status_check_in_at_idx" ON "walkin_queue"("organization_id", "clinic_location_id", "status", "check_in_at");
CREATE INDEX IF NOT EXISTS "walkin_queue_patient_id_idx" ON "walkin_queue"("patient_id");
CREATE INDEX IF NOT EXISTS "walkin_queue_lead_id_idx" ON "walkin_queue"("lead_id");
CREATE UNIQUE INDEX IF NOT EXISTS "walkin_devices_token_hash_key" ON "walkin_devices"("token_hash");
CREATE INDEX IF NOT EXISTS "walkin_devices_organization_id_clinic_location_id_idx" ON "walkin_devices"("organization_id", "clinic_location_id");

-- AddForeignKey
DO $$
BEGIN
    ALTER TABLE "walkin_queue" ADD CONSTRAINT "walkin_queue_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER TABLE "walkin_queue" ADD CONSTRAINT "walkin_queue_clinic_location_id_fkey" FOREIGN KEY ("clinic_location_id") REFERENCES "sch_clinic_locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER TABLE "walkin_queue" ADD CONSTRAINT "walkin_queue_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "sch_providers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER TABLE "walkin_queue" ADD CONSTRAINT "walkin_queue_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER TABLE "walkin_queue" ADD CONSTRAINT "walkin_queue_lead_id_fkey" FOREIGN KEY ("lead_id") REFERENCES "leads"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER TABLE "walkin_queue" ADD CONSTRAINT "walkin_queue_resulting_appointment_id_fkey" FOREIGN KEY ("resulting_appointment_id") REFERENCES "appointments"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER TABLE "walkin_devices" ADD CONSTRAINT "walkin_devices_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER TABLE "walkin_devices" ADD CONSTRAINT "walkin_devices_clinic_location_id_fkey" FOREIGN KEY ("clinic_location_id") REFERENCES "sch_clinic_locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;
