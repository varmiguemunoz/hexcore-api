-- Add 'comm_message' variant so File records can point to a CommMessage as owner entity.
ALTER TYPE "enum_files_entity_type" ADD VALUE IF NOT EXISTS 'comm_message';

-- Add 'mms_inbound' variant so File records ingested from inbound Twilio MMS are traceable to that source.
ALTER TYPE "enum_files_upload_source" ADD VALUE IF NOT EXISTS 'mms_inbound';

-- Allow File.uploaded_by to be NULL for external ingest paths (inbound MMS from a patient who is not a QliniQ user).
-- Existing rows keep their non-null uploaded_by; new rows may set it to NULL.
ALTER TABLE "files" ALTER COLUMN "uploaded_by" DROP NOT NULL;
