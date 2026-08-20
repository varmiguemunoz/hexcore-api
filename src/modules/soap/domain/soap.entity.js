import {
  SoapCaseNotFoundError,
  SoapNoteNotFoundError,
  SoapTemplateNotFoundError,
  SoapNoteNotEditableError,
  SoapNoteAmendNotAllowedError
} from './soap.errors.js';

export class SoapEntity {
  static assertCaseExists(caseItem) {
    if (!caseItem) throw new SoapCaseNotFoundError();
  }

  static assertTemplateExists(template, key) {
    if (!template) throw new SoapTemplateNotFoundError(key);
  }

  static assertNoteExists(note) {
    if (!note) throw new SoapNoteNotFoundError();
  }

  static assertEditable(note) {
    if (note.status !== 'draft') throw new SoapNoteNotEditableError();
  }

  static assertFinalizable(note) {
    if (note.status !== 'draft') throw new SoapNoteNotEditableError('Only draft notes can be finalized');
  }

  static assertAmendable(note) {
    if (note.status !== 'finalized') throw new SoapNoteAmendNotAllowedError();
  }

  static buildCreateData(
    { organizationId, caseId, accidentDate, painScale, bodyParts, subjective, objective, assessment, plan, createdBy },
    caseItem,
    template
  ) {
    return {
      organizationId,
      caseId,
      patientId: caseItem.patientId,
      templateId: template.id,
      accidentDate: accidentDate ?? caseItem.incidentDate ?? null,
      painScale: painScale ?? null,
      bodyParts: bodyParts ?? null,
      subjective: subjective ?? null,
      objective: objective ?? null,
      assessment: assessment ?? null,
      plan: plan ?? null,
      createdBy
    };
  }

  static buildUpdateData({ subjective, objective, assessment, plan, accidentDate, painScale, bodyParts, updatedBy }) {
    const data = { updatedBy };
    if (subjective !== undefined) data.subjective = subjective;
    if (objective !== undefined) data.objective = objective;
    if (assessment !== undefined) data.assessment = assessment;
    if (plan !== undefined) data.plan = plan;
    if (accidentDate !== undefined) data.accidentDate = accidentDate;
    if (painScale !== undefined) data.painScale = painScale;
    if (bodyParts !== undefined) data.bodyParts = bodyParts;
    return data;
  }

  static buildVersionSnapshot(note, { amendedBy, reason }) {
    return {
      soapNoteId: note.id,
      version: note.version,
      snapshot: {
        status: note.status,
        subjective: note.subjective,
        objective: note.objective,
        assessment: note.assessment,
        plan: note.plan,
        accidentDate: note.accidentDate,
        painScale: note.painScale,
        bodyParts: note.bodyParts,
        signedByUserId: note.signedByUserId,
        signedAt: note.signedAt,
        pdfCaseFileId: note.pdfCaseFileId
      },
      amendedBy,
      reason: reason ?? null
    };
  }

  static buildAmendData(note, userId) {
    return {
      status: 'draft',
      version: note.version + 1,
      signedByUserId: null,
      signedAt: null,
      updatedBy: userId
    };
  }

  static buildFinalizeData(userId) {
    return {
      status: 'finalized',
      signedByUserId: userId,
      signedAt: new Date(),
      updatedBy: userId
    };
  }
}
