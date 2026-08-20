-- CreateEnum
CREATE TYPE "enum_email_audits_class" AS ENUM ('order', 'notification');

-- CreateEnum
CREATE TYPE "enum_email_audits_status" AS ENUM ('queued', 'sent', 'delivered', 'failed');

-- CreateTable
CREATE TABLE "email_audits" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "triggered_by_user_id" INTEGER,
    "email_class" "enum_email_audits_class" NOT NULL,
    "source_type" VARCHAR(100) NOT NULL,
    "source_id" INTEGER,
    "recipients" TEXT[],
    "from_address" VARCHAR(255) NOT NULL,
    "reply_to" VARCHAR(255),
    "subject" VARCHAR(500),
    "source_tracking_id" VARCHAR(255),
    "status" "enum_email_audits_status" NOT NULL DEFAULT 'queued',
    "failure_reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "email_audits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "email_audits_organization_id_idx" ON "email_audits"("organization_id");

-- CreateIndex
CREATE INDEX "email_audits_source_type_source_id_idx" ON "email_audits"("source_type", "source_id");

-- CreateIndex
CREATE INDEX "email_audits_status_organization_id_idx" ON "email_audits"("status", "organization_id");

-- CreateIndex
CREATE INDEX "email_audits_created_at_organization_id_idx" ON "email_audits"("created_at", "organization_id");

-- CreateIndex
CREATE INDEX "email_audits_source_tracking_id_idx" ON "email_audits"("source_tracking_id");

-- AddForeignKey
ALTER TABLE "email_audits" ADD CONSTRAINT "email_audits_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_audits" ADD CONSTRAINT "email_audits_triggered_by_user_id_fkey" FOREIGN KEY ("triggered_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
