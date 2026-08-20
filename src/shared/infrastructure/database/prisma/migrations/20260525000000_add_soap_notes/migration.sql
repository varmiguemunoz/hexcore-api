-- CreateEnum
CREATE TYPE "enum_soap_note_status" AS ENUM ('draft', 'finalized', 'amended');

-- CreateTable
CREATE TABLE "soap_templates" (
    "id" SERIAL NOT NULL,
    "key" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "fields" JSONB NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "soap_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "soap_notes" (
    "id" SERIAL NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "case_id" INTEGER NOT NULL,
    "patient_id" INTEGER NOT NULL,
    "template_id" INTEGER NOT NULL,
    "status" "enum_soap_note_status" NOT NULL DEFAULT 'draft',
    "subjective" JSONB,
    "objective" JSONB,
    "assessment" JSONB,
    "plan" JSONB,
    "accident_date" DATE,
    "pain_scale" SMALLINT,
    "body_parts" JSONB,
    "signed_by_user_id" INTEGER,
    "signed_at" TIMESTAMPTZ(6),
    "pdf_case_file_id" INTEGER,
    "version" SMALLINT NOT NULL DEFAULT 1,
    "created_by" INTEGER NOT NULL,
    "updated_by" INTEGER,
    "deleted_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "soap_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "soap_note_versions" (
    "id" SERIAL NOT NULL,
    "soap_note_id" INTEGER NOT NULL,
    "version" SMALLINT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "amended_by" INTEGER,
    "reason" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "soap_note_versions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "soap_templates_key_key" ON "soap_templates"("key");

-- CreateIndex
CREATE INDEX "soap_notes_case_id_idx" ON "soap_notes"("case_id");

-- CreateIndex
CREATE INDEX "soap_notes_patient_id_idx" ON "soap_notes"("patient_id");

-- CreateIndex
CREATE INDEX "soap_notes_organization_id_case_id_idx" ON "soap_notes"("organization_id", "case_id");

-- CreateIndex
CREATE INDEX "soap_notes_created_at_organization_id_idx" ON "soap_notes"("created_at", "organization_id");

-- CreateIndex
CREATE INDEX "soap_note_versions_soap_note_id_idx" ON "soap_note_versions"("soap_note_id");

-- CreateIndex
CREATE UNIQUE INDEX "soap_note_versions_soap_note_id_version_key" ON "soap_note_versions"("soap_note_id", "version");

-- AddForeignKey
ALTER TABLE "soap_notes" ADD CONSTRAINT "soap_notes_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "soap_templates"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "soap_notes" ADD CONSTRAINT "soap_notes_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "soap_note_versions" ADD CONSTRAINT "soap_note_versions_soap_note_id_fkey" FOREIGN KEY ("soap_note_id") REFERENCES "soap_notes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
