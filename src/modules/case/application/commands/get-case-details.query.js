import { CaseNotFoundError } from '../../domain/case.errors.js';

export class GetCaseDetailsQuery {
  constructor({ caseRepo, caseActivityRepo }) {
    this._caseRepo = caseRepo;
    this._caseActivityRepo = caseActivityRepo;
  }

  async execute({ caseId, organizationId }) {
    const caseItem = await this._caseRepo.findCaseWithDetails({
      caseId,
      organizationId
    });

    if (!caseItem) {
      throw new CaseNotFoundError();
    }

    // Get timeline activities
    const timeline = await this._caseActivityRepo.findActivities({
      organizationId,
      entityType: 'case',
      entityId: caseId,
      limit: 20
    });

    // Calculate quick stats
    const daysOpen = Math.ceil((new Date() - new Date(caseItem.createdAt)) / (1000 * 60 * 60 * 24));
    const activitiesCount = timeline.length;

    const completionMap = {
      intake: 25,
      treatment: 50,
      legal: 75,
      completed: 100,
      archived: 100
    };
    const completionPercent = completionMap[caseItem.status] || 0;

    return {
      case: {
        id: caseItem.id,
        caseNumber: caseItem.caseNumber,
        title: caseItem.title,
        description: caseItem.caseDescription,
        incidentDate: caseItem.incidentDate,
        incidentType: caseItem.incidentType,
        status: caseItem.status,
        priority: caseItem.priority,
        assignedTo: caseItem.assignedTo,
        assignedToName: caseItem.assignedUser
          ? `${caseItem.assignedUser.firstName} ${caseItem.assignedUser.lastName}`
          : null,
        originalLeadId: caseItem.originalLeadId,
        leadSource: caseItem.leadSource,
        referralAttribution: caseItem.referralAttribution,
        medicalProviderId: caseItem.medicalProviderId || null,
        medicalProvider: caseItem.medicalProvider
          ? {
              id: caseItem.medicalProvider.id,
              locationName: caseItem.medicalProvider.locationName,
              providerName: caseItem.medicalProvider.providerName,
              email: caseItem.medicalProvider.email,
              phone: caseItem.medicalProvider.phone,
              active: caseItem.medicalProvider.active
            }
          : null,
        referralContactId: caseItem.referralContactId || null,
        lawFirmName: caseItem.lawFirmName,
        majorOrMinorInjury: caseItem.majorOrMinorInjury,
        typeOfInjury: caseItem.typeOfInjury,
        paymentStatus: caseItem.paymentStatus,
        expectedPayment: caseItem.expectedPayment,
        paymentReceived: caseItem.paymentReceived,
        notes: caseItem.notes,
        createdAt: caseItem.createdAt,
        updatedAt: caseItem.updatedAt
      },
      patient: {
        name: `${caseItem.patient.firstName} ${caseItem.patient.lastName}`,
        email: caseItem.patient.email,
        phone: caseItem.patient.phone,
        dateOfBirth: caseItem.patient.dateOfBirth,
        maritalStatus: caseItem.patient.maritalStatus,
        last4DigitsOfSSN: caseItem.patient.last4DigitsOfSSN,
        address: caseItem.patient.address,
        emergencyContact: caseItem.patient.emergencyContactName
      },
      treatment: {
        type: caseItem.treatmentType,
        provider: caseItem.treatmentProvider,
        startDate: caseItem.treatmentStartDate,
        estimatedDuration: caseItem.estimatedDuration,
        currentPhase: caseItem.currentPhase,
        nextAppointment: caseItem.nextAppointment,
        treatmentNotes: caseItem.treatmentNotes
      },
      legal: {
        attorneyFirm: caseItem.attorneyFirm,
        attorneyContact: caseItem.attorneyContact,
        caseType: caseItem.caseType,
        expectedSettlement: caseItem.expectedSettlement,
        settlementDate: caseItem.settlementDate,
        legalNotes: caseItem.legalNotes
      },
      timeline: timeline.map((activity) => ({
        id: activity.id,
        action: activity.action, // `type` → `action`; `title` removed — not in Activity schema
        description: activity.description,
        userId: activity.userId,
        userName: activity.user ? `${activity.user.firstName} ${activity.user.lastName}` : 'System',
        createdAt: activity.createdAt
      })),
      quickStats: {
        daysOpen,
        activitiesCount,
        completionPercent
      }
    };
  }
}
