export class LeadResponseMapper {
  static toCreateResponse(lead, patient) {
    return {
      lead: {
        id: lead.id,
        patientId: patient.id,
        firstName: patient.firstName,
        lastName: patient.lastName,
        middleName: patient.middleName,
        email: patient.email,
        phone: patient.phone,
        statusId: lead.statusId,
        caseType: lead.caseType,
        dateOfIncident: lead.dateOfIncident,
        incidentDescription: lead.incidentDescription,
        assignedIntakeCoordinatorId: lead.assignedIntakeCoordinatorId,
        legalRepresentationStatus: lead.legalRepresentationStatus,
        sourceId: lead.sourceId,
        referralPartnerId: lead.referralPartnerId,
        attorneyPartnerId: lead.attorneyPartnerId,
        priority: lead.priority,
        estimatedValue: lead.estimatedValue ?? null,
        notes: lead.notes ?? null
      }
    };
  }

  static toUpdatePatientResponse(lead) {
    const patient = lead?.patient;
    return {
      patientDetails: {
        id: patient?.id ?? null,
        firstName: patient?.firstName ?? null,
        middleName: patient?.middleName ?? null,
        lastName: patient?.lastName ?? null,
        email: patient?.email ?? null,
        phone: patient?.phone ?? null,
        dateOfBirth: patient?.dateOfBirth ?? null,
        address: patient?.address ?? null,
        city: patient?.city ?? null,
        state: patient?.state ?? null,
        zipCode: patient?.zipCode ?? null,
        gender: patient?.gender ?? null,
        maritalStatus: patient?.maritalStatus ?? null,
        last4DigitsOfSSN: patient?.last4DigitsOfSSN ?? null,
        preferredLanguage: patient?.preferredLanguage ?? null,
        preferredContact: patient?.preferredContact ?? null,
        emergencyContactName: patient?.emergencyContactName ?? null,
        emergencyContactPhone: patient?.emergencyContactPhone ?? null,
        emergencyContactRelation: patient?.emergencyContactRelation ?? null
      }
    };
  }

  static toUpdateNewLeadResponse(lead) {
    return {
      lead: {
        id: lead.id,
        patientId: lead.patient?.id ?? null,
        firstName: lead.patient?.firstName ?? null,
        middleName: lead.patient?.middleName ?? null,
        lastName: lead.patient?.lastName ?? null,
        email: lead.patient?.email ?? null,
        phone: lead.patient?.phone ?? null,
        gender: lead.patient?.gender ?? null,
        maritalStatus: lead.patient?.maritalStatus ?? null,
        last4DigitsOfSSN: lead.patient?.last4DigitsOfSSN ?? null,
        state: lead.patient?.state ?? null,
        city: lead.patient?.city ?? null,
        zipCode: lead.patient?.zipCode ?? null,
        address: lead.patient?.address ?? null,
        emergencyContactName: lead.patient?.emergencyContactName ?? null,
        emergencyContactPhone: lead.patient?.emergencyContactPhone ?? null,
        emergencyContactRelation: lead.patient?.emergencyContactRelation ?? null,
        statusId: lead.statusId,
        caseType: lead.caseType,
        dateOfIncident: lead.dateOfIncident,
        incidentDescription: lead.incidentDescription,
        assignedIntakeCoordinatorId: lead.assignedIntakeCoordinatorId,
        legalRepresentationStatus: lead.legalRepresentationStatus,
        sourceId: lead.sourceId,
        referralPartnerId: lead.referralPartnerId,
        attorneyPartnerId: lead.attorneyPartnerId,
        priority: lead.priority,
        estimatedValue: lead.estimatedValue ?? null,
        notes: lead.notes ?? null,
        updatedAt: lead.updatedAt
      }
    };
  }

  static toUpdateLeadStatusResponse(lead) {
    return {
      lead: {
        id: lead.id,
        firstName: lead.patient?.firstName ?? null,
        lastName: lead.patient?.lastName ?? null,
        statusId: lead.statusId,
        updatedAt: lead.updatedAt
      }
    };
  }

  static toConvertLeadResponse(lead, newCase) {
    return {
      case: {
        id: newCase.id,
        caseNumber: newCase.caseNumber,
        statusId: newCase.statusId,
        createdAt: newCase.createdAt
      },
      lead: {
        id: lead.id,
        convertedAt: lead.convertedAt
      }
    };
  }

  static toUpdateIntakeResponse(lead) {
    return {
      leadInformation: {
        id: lead.id,
        statusId: lead.statusId,
        statusCode: lead.status?.code ?? null,
        statusName: lead.status?.name ?? null,
        assignedIntakeCoordinatorId: lead.assignedIntakeCoordinatorId,
        sourceId: lead.sourceId,
        marketingChannelId: lead.marketingChannelId,
        referralPartnerId: lead.referralPartnerId,
        referralPartner: lead.referralPartner
          ? {
              id: lead.referralPartner.id,
              organizationName: lead.referralPartner.organizationName,
              partnerType: lead.referralPartner.partnerType
            }
          : null,
        attorneyPartnerId: lead.attorneyPartnerId,
        priority: lead.priority,
        estimatedValue: lead.estimatedValue ?? null,
        notes: lead.notes ?? null
      },
      incidentInformation: {
        caseType: lead.caseType,
        dateOfIncident: lead.dateOfIncident,
        incidentDescription: lead.incidentDescription,
        legalRepresentationStatus: lead.legalRepresentationStatus
      }
    };
  }
}
