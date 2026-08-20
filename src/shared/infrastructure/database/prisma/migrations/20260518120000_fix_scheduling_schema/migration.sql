-- SchProvider: add calendarColor and active
ALTER TABLE "sch_providers" ADD COLUMN IF NOT EXISTS "calendar_color" VARCHAR(7) NOT NULL DEFAULT '#4ECDC4';
ALTER TABLE "sch_providers" ADD COLUMN IF NOT EXISTS "active" BOOLEAN NOT NULL DEFAULT true;

-- SchAppointmentType: add code, price, requiresReferral, active
ALTER TABLE "sch_appointment_types" ADD COLUMN IF NOT EXISTS "code" VARCHAR(20) NOT NULL DEFAULT '';
ALTER TABLE "sch_appointment_types" ADD COLUMN IF NOT EXISTS "price" DECIMAL(10,2);
ALTER TABLE "sch_appointment_types" ADD COLUMN IF NOT EXISTS "requires_referral" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "sch_appointment_types" ADD COLUMN IF NOT EXISTS "active" BOOLEAN NOT NULL DEFAULT true;

-- SchClinicLocation: add active
ALTER TABLE "sch_clinic_locations" ADD COLUMN IF NOT EXISTS "active" BOOLEAN NOT NULL DEFAULT true;

-- Backfill code from name (slugified, max 20 chars) for any existing rows, then drop the default
UPDATE "sch_appointment_types" SET "code" = LOWER(REGEXP_REPLACE(SUBSTRING("name", 1, 20), '[^a-zA-Z0-9]', '_', 'g')) WHERE "code" = '';
ALTER TABLE "sch_appointment_types" ALTER COLUMN "code" DROP DEFAULT;

-- Unique constraint on (code, organization_id)
CREATE UNIQUE INDEX IF NOT EXISTS "sch_appointment_types_code_organization_id_key" ON "sch_appointment_types"("code", "organization_id");

-- Appointments: change start_time/end_time from Timestamptz to VarChar(5)
ALTER TABLE "appointments" ALTER COLUMN "start_time" TYPE VARCHAR(5) USING TO_CHAR("start_time"::TIMESTAMPTZ AT TIME ZONE 'UTC', 'HH24:MI');
ALTER TABLE "appointments" ALTER COLUMN "end_time" TYPE VARCHAR(5) USING TO_CHAR("end_time"::TIMESTAMPTZ AT TIME ZONE 'UTC', 'HH24:MI');

-- Appointments: make title and duration_minutes nullable
ALTER TABLE "appointments" ALTER COLUMN "title" DROP NOT NULL;
ALTER TABLE "appointments" ALTER COLUMN "duration_minutes" DROP NOT NULL;