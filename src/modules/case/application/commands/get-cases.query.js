import { clinicDisplayName } from '../../infrastructure/case-treatment.helpers.js';

export class GetCasesQuery {
  constructor({ caseRepo }) {
    this._caseRepo = caseRepo;
  }

  async execute({
    organizationId,
    page,
    limit,
    search,
    status,
    priority,
    paymentStatus,
    assignedTo,
    showArchived,
    sortBy,
    sortOrder
  }) {
    const { count, rows } = await this._caseRepo.findCases({
      organizationId,
      page,
      limit,
      search,
      status,
      priority,
      paymentStatus,
      assignedTo,
      showArchived,
      sortBy,
      sortOrder
    });

    const cases = rows.map((caseItem) => {
      const { assignedUser, patient, treatments } = caseItem;

      return {
        caseInformation: {
          id: caseItem.id,
          patientId: caseItem.patientId ?? patient?.id ?? null,
          caseNumber: caseItem.caseNumber,
          title: caseItem.title,
          description: caseItem.description,
          status: caseItem.status?.code ?? null,
          statusName: caseItem.status?.name ?? null,
          priority: caseItem.priority,
          incidentDate: caseItem.incidentDate,
          incidentType: caseItem.incidentType,
          majorOrMinorInjury: caseItem.majorOrMinorInjury,
          typeOfInjury: caseItem.typeOfInjury,
          referralCompanyId: caseItem.referralCompanyId
        },
        referralInformations: {
          leadSource: caseItem.leadSource,
          referralSource: caseItem.referralSourceCatalog?.name ?? null,
          referralStatus: caseItem.referralStatus,
          referralAgreement: caseItem.referralAgreement,
          referralAttribution: caseItem.referralAttribution,
          assignedTo: caseItem.assignedTo,
          assignedUserDetails: assignedUser
        },
        patientDetails: {
          id: patient?.id ?? caseItem.patientId ?? null,
          firstName: patient?.firstName || '',
          middleName: patient?.middleName || '',
          lastName: patient?.lastName || '',
          email: patient?.email || '',
          phone: patient?.phone || '',
          dateOfBirth: patient?.dateOfBirth || null,
          gender: patient?.gender || '',
          maritalStatus: patient?.maritalStatus || '',
          last4DigitsOfSSN: patient?.last4DigitsOfSSN || '',
          preferredLanguage: patient?.preferredLanguage || '',
          preferredContact: patient?.preferredContact || '',
          emergencyContactName: patient?.emergencyContactName || '',
          emergencyContactPhone: patient?.emergencyContactPhone || '',
          emergencyContactRelation: patient?.emergencyContactRelation || '',
          street: patient?.address || '',
          city: patient?.city || '',
          state: patient?.state || '',
          zipCode: patient?.zipCode || ''
        },
        incidentInformation: {
          incidentDate: caseItem.incidentDate,
          incidentType: caseItem.incidentType
        },
        treatmentInformation: (treatments || []).map((t) => ({
          id: t.id,
          treatmentProvider: clinicDisplayName(t.treatmentProvider),
          treatmentProviderId: t.treatmentProviderId || null,
          treatmentType: t.treatmentType,
          treatmentStartDate: t.treatmentStartDate,
          totalBill: t.totalBill,
          totalBalance: t.totalBalance,
          isStillTreating: t.isStillTreating,
          receivedBilling: t.receivedBilling,
          haveAllRecords: t.haveAllRecords,
          diagnoses: t.diagnoses || []
        })),
        financialInformation: {
          totalBilled: caseItem.totalBilled,
          amountAgreed: caseItem.amountAgreed,
          amountPaid: caseItem.amountPaid,
          outstandingBalance: caseItem.outstandingBalance,
          lienType: caseItem.lienType,
          lienStatus: caseItem.lienStatus
        },
        paymentInformation: {
          paymentStatus: caseItem.paymentStatus,
          expectedPayment: caseItem.expectedPayment,
          paymentReceived: caseItem.paymentReceived,
          paymentDate: caseItem.paymentDate,
          paymentNotes: caseItem.paymentNotes
        },
        archivedAt: caseItem.archivedAt,
        archivedBy: caseItem.archivedBy,
        archiveReason: caseItem.archiveReason,
        archiveNotes: caseItem.archiveNotes,
        createdAt: caseItem.createdAt,
        updatedAt: caseItem.updatedAt
      };
    });

    return {
      cases,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        totalItems: count,
        itemsPerPage: limit
      }
    };
  }
}
