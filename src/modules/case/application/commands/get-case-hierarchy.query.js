import { CaseNotFoundError } from '../../domain/case.errors.js';
import { clinicDisplayName } from '../../infrastructure/case-treatment.helpers.js';
import { toNumberOrNull, toTextOrNull } from '../../../../shared/utils/utils.js';

export class GetCaseHierarchyQuery {
  constructor({ caseRepo, caseActivityRepo }) {
    this._caseRepo = caseRepo;
    this._caseActivityRepo = caseActivityRepo;
  }

  #buildReferralAttributionFallback(caseData) {
    const leadSource = toTextOrNull(caseData.leadSource) || toTextOrNull(caseData.originalLead?.leadSource);
    const referralSourceName =
      toTextOrNull(caseData.referralSourceCatalog?.name) ||
      toTextOrNull(caseData.originalLead?.referralSourceCatalog?.name);

    if (leadSource && referralSourceName) return `${leadSource} -> ${referralSourceName}`;
    return leadSource || null;
  }

  #extractNoteFromActivity(activity) {
    if (!activity) return null;
    // `activity.type` → `activity.action` — Activity schema uses `action` field
    if (activity.action === 'note_added') return toTextOrNull(activity.description);
    if (activity.action === 'case_status_changed') return toTextOrNull(activity.metadata?.notes);
    return null;
  }

  async execute({ caseId, organizationId }) {
    const caseData = await this._caseRepo.findCaseHierarchyById(caseId, organizationId);
    if (!caseData) throw new CaseNotFoundError(`Case with id ${caseId} not found`);
    const activities = await this._caseActivityRepo.findActivities({
      organizationId,
      entityType: 'case',
      entityId: caseId,
      limit: 100
    });

    const treatments = Array.isArray(caseData.treatments) ? caseData.treatments : [];
    const treatmentTotalBill = treatments.reduce((acc, t) => acc + (toNumberOrNull(t.totalBill) || 0), 0);
    const treatmentTotalBalance = treatments.reduce((acc, t) => acc + (toNumberOrNull(t.totalBalance) || 0), 0);
    const notesTimeline = (Array.isArray(activities) ? activities : [])
      .map((activity) => {
        const note = this.#extractNoteFromActivity(activity);
        if (!note) return null;
        const userName =
          activity.user && (activity.user.firstName || activity.user.lastName)
            ? `${activity.user.firstName || ''} ${activity.user.lastName || ''}`.trim()
            : 'System';

        return {
          id: activity.id,
          action: activity.action, // `type` → `action`; `title` removed — not in Activity schema
          note,
          createdAt: activity.createdAt,
          userId: activity.userId || null,
          userName
        };
      })
      .filter(Boolean);
    const latestTimelineNote = notesTimeline.length > 0 ? notesTimeline[0].note : null;
    const persistedCaseNote = toTextOrNull(caseData.notes);
    const statusNote = persistedCaseNote || latestTimelineNote || null;
    const referralContact = caseData.referralContact || caseData.originalLead?.referralContact || null;

    const files = await this._caseRepo.findCaseFilesByCaseId({ organizationId, caseId });

    // CaseFile fields: s3Key (not filePath), documentName (not fileDisplayName),
    // originalFilename (not fileName), mimeType (not fileType)
    const attachmentFiles = files.map((f) => ({
      caseFileId: f.id,
      url: f.s3Key,
      fileName: f.originalFilename,
      fileDisplayName: f.documentName || f.originalFilename,
      fileType: f.mimeType ?? null,
      category: f.category?.code ?? null,
      uploadedBy: f.uploadedByUser
        ? `${f.uploadedByUser.firstName || ''} ${f.uploadedByUser.lastName || ''}`.trim()
        : null,
      createdAt: f.createdAt
    }));

    // Reverse map DB Enums to UI values for the form
    const reverseLienTypeMapping = {
      lop: 'lop',
      medpay: 'medpay',
      lien: 'lien',
      other: 'other'
    };

    const reverseLienStatusMapping = {
      pending: 'pending',
      negotiating: 'negotiating',
      satisfied: 'satisfied',
      withdrawn: 'withdrawn'
    };

    return {
      caseInformation: {
        id: caseData.id,
        caseNumber: caseData.caseNumber,
        description: caseData.caseDescription,
        status: caseData.status?.code || null,
        priority: caseData.priority || null,
        assignedTo: caseData.assignedToId,
        assignedToName: caseData.assignedUser
          ? `${caseData.assignedUser.firstName || ''} ${caseData.assignedUser.lastName || ''}`.trim()
          : null,
        originalLeadId: caseData.originalLeadId,
        leadSource: caseData.leadSource,
        referralSource: caseData.referralSourceCatalog?.name ?? null,
        referralAttribution:
          toTextOrNull(caseData.referralAttribution) || this.#buildReferralAttributionFallback(caseData),
        referralContact: referralContact
          ? {
              id: referralContact.id,
              type: referralContact.type,
              companyName: referralContact.companyName,
              contactPersonName: referralContact.contactPersonName,
              email: referralContact.email,
              phone: referralContact.phone
            }
          : null,
        referralPartnerId: caseData.referralPartnerId,
        referralPartner: caseData.referralPartner
          ? {
              id: caseData.referralPartner.id,
              companyName: caseData.referralPartner.organizationName,
              contactPersonName: null
            }
          : null,
        referredOutPartnerId: caseData.referredOutPartnerId,
        referredOutPartner: caseData.referredOutPartner
          ? {
              id: caseData.referredOutPartner.id,
              companyName: caseData.referredOutPartner.organizationName,
              contactPersonName: null
            }
          : null,
        lawFirmName: caseData.lawFirmName,
        referralStatus: caseData.referralStatus ?? null,
        referralAgreement: caseData.referralAgreement ?? null,
        referredOut: caseData.referredOut ?? false,
        majorOrMinorInjury: caseData.majorOrMinorInjury,
        typeOfInjury: toTextOrNull(caseData.typeOfInjury)
          ? toTextOrNull(caseData.typeOfInjury).split(', ').filter(Boolean)
          : [],
        notes: caseData.notes,
        attachments: attachmentFiles || [],
        createdAt: caseData.createdAt,
        updatedAt: caseData.updatedAt
      },
      statusInformation: {
        id: caseData.id,
        status: caseData.status?.code || null,
        priority: caseData.priority || null,
        updatedAt: caseData.updatedAt,
        notes: statusNote,
        archivedAt: caseData.archivedAt || null,
        archiveReason: caseData.archiveReason || null,
        archiveNotes: caseData.archiveNotes || null
      },
      incidentInformation: {
        incidentDate: caseData.incidentDate,
        incidentType: caseData.incidentType,
        incidentDescription: toTextOrNull(caseData.incidentDescription) || toTextOrNull(caseData.caseDescription)
      },
      treatmentInformation: {
        firstMedicalVisit: caseData.firstMedicalVisit,
        totalNumberOfVisits: caseData.totalNumberOfVisits,
        lastMedicalVisit: caseData.lastMedicalVisit,
        providers: treatments.map((t) => ({
          id: t.id,
          treatmentProvider: clinicDisplayName(t.treatmentProvider),
          treatmentProviderId: t.treatmentProviderId || null,
          treatmentType: t.treatmentType,
          treatmentStartDate: t.treatmentStartDate,
          isStillTreating: t.isStillTreating,
          haveAllRecords: t.haveAllRecords,
          receivedBilling: t.receivedBilling,
          totalBill: toNumberOrNull(t.totalBill),
          totalBalance: toNumberOrNull(t.totalBalance),
          attachment: t.attachment || [],
          diagnoses: (t.diagnoses || []).map((dx) => ({
            date: dx.dxDate ? dx.dxDate.toISOString().split('T')[0] : null,
            code: dx.dxCode,
            description: dx.dxDescription
          }))
        })),
        summary: {
          providersCount: treatments.length,
          totalBill: treatmentTotalBill,
          totalBalance: treatmentTotalBalance
        }
      },
      financialInformation: {
        paymentStatus: caseData.paymentStatus,
        expectedPayment: toNumberOrNull(caseData.expectedPayment),
        paymentReceived: toNumberOrNull(caseData.paymentReceived),
        paymentDate: caseData.paymentDate,
        expectedSettlement: toNumberOrNull(caseData.expectedSettlement),
        settlementDate: caseData.settlementDate,
        totalBilled: toNumberOrNull(caseData.totalAmountBilled),
        amountAgreed: toNumberOrNull(caseData.amountAgreed),
        amountPaid: toNumberOrNull(caseData.amountPaid),
        outstandingBalance: toNumberOrNull(caseData.outstandingBalance),
        lienType: reverseLienTypeMapping[caseData.lienLopType] || caseData.lienLopType,
        lienStatus: reverseLienStatusMapping[caseData.lienStatus] || caseData.lienStatus,
        referralStatus: caseData.referralStatus,
        referralAgreement: caseData.referralAgreement
      },
      legalInformation: {
        assignedAttorney: null,
        caseType: caseData.caseType,
        legalNotes: caseData.legalNotes,
        attorneyContact: caseData.attorneyContact || null
      },
      notesTimeline,
      patientInformation: {
        id: caseData.patient?.id || null,
        firstName: caseData.patient?.firstName || null,
        middleName: caseData.patient?.middleName || null,
        lastName: caseData.patient?.lastName || null,
        preferredContact: caseData.patient?.preferredContact || null,
        preferredLanguage: caseData.patient?.preferredLanguage || null,
        emergencyContactName: caseData.patient?.emergencyContactName || null,
        emergencyContactPhone: caseData.patient?.emergencyContactPhone || null,
        emergencyContactRelation: caseData.patient?.emergencyContactRelation || null,
        gender: caseData.patient?.gender || null,
        maritalStatus: caseData.patient?.maritalStatus || null,
        last4DigitsOfSSN: caseData.patient?.last4DigitsOfSSN || null,
        email: caseData.patient?.email || null,
        phone: caseData.patient?.phone || null,
        dateOfBirth: caseData.patient?.dateOfBirth || null,
        address: caseData.patient?.address || null,
        city: caseData.patient?.city || null,
        state: caseData.patient?.state || null,
        zipCode: caseData.patient?.zipCode || null
      },
      organizationInformation: {
        id: caseData.organization?.id || null,
        companyName: caseData.organization?.companyName || null,
        email: caseData.organization?.email || null,
        phone: caseData.organization?.phone || null,
        address: caseData.organization?.address || null,
        city: caseData.organization?.city || null,
        state: caseData.organization?.state || null,
        zipCode: caseData.organization?.zipCode || null,
        taxId: caseData.organization?.taxId || null,
        website: caseData.organization?.website || null,
        legalName: caseData.organization?.legalName || null,
        currency: caseData.organization?.currency || null,
        timezone: caseData.organization?.timezone || null,
        businessType: caseData.organization?.businessType || null
      }
    };
  }
}
