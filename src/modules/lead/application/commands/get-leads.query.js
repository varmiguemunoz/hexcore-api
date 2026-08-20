export class GetLeadsQuery {
  constructor({ leadRepo }) {
    this._repo = leadRepo;
  }

  async execute({ organizationId, page, limit, search, status, assignedTo, includeConverted }) {
    // `leadSource` (string filter) removed — source filtering now uses sourceId (FK integer)
    const { count, rows: leads } = await this._repo.findLeads({
      organizationId,
      page,
      limit,
      search,
      status,
      assignedTo,
      includeConverted
    });

    const formattedLeads = leads.map((lead) => ({
      leadInformation: {
        id: lead.id,
        patientId: lead.patientId,

        // Assignment — relation is `assignedIntakeCoordinator`
        assignedIntakeCoordinatorId: lead.assignedIntakeCoordinatorId,
        assignedToName: lead.assignedIntakeCoordinator
          ? `${lead.assignedIntakeCoordinator.firstName} ${lead.assignedIntakeCoordinator.lastName}`.trim()
          : null,

        // Status — relation object with code/name/color
        statusId: lead.statusId,
        statusCode: lead.status?.code ?? null,
        statusName: lead.status?.name ?? null,
        statusColor: lead.status?.color ?? null,

        // Referral — FK integers + partner relation
        sourceId: lead.sourceId,
        sourceCode: lead.source?.code ?? null,
        sourceName: lead.source?.name ?? null,
        /** @deprecated use sourceName — kept for older clients */
        leadSource: lead.source?.name ?? null,
        marketingChannelId: lead.marketingChannelId,
        marketingChannelName: lead.marketingChannel?.name ?? null,
        referralPartnerId: lead.referralPartnerId,
        referralPartner: lead.referralPartner
          ? {
              id: lead.referralPartner.id,
              organizationName: lead.referralPartner.organizationName,
              partnerType: lead.referralPartner.partnerType
            }
          : null,

        // Attorney + legal
        attorneyPartnerId: lead.attorneyPartnerId,
        legalRepresentationStatus: lead.legalRepresentationStatus,

        // Additional lead fields
        priority: lead.priority,
        estimatedValue: lead.estimatedValue ?? null,
        notes: lead.notes ?? null
      },
      incidentInformation: {
        caseType: lead.caseType,
        dateOfIncident: lead.dateOfIncident,
        incidentDescription: lead.incidentDescription
      },
      patientDetails: {
        id: lead.patient?.id ?? lead.patientId ?? null,
        firstName: lead.patient?.firstName ?? null,
        middleName: lead.patient?.middleName ?? null,
        lastName: lead.patient?.lastName ?? null,
        preferredContact: lead.patient?.preferredContact ?? null,
        preferredLanguage: lead.patient?.preferredLanguage ?? null,
        emergencyContactName: lead.patient?.emergencyContactName ?? null,
        emergencyContactPhone: lead.patient?.emergencyContactPhone ?? null,
        emergencyContactRelation: lead.patient?.emergencyContactRelation ?? null,
        gender: lead.patient?.gender ?? null,
        maritalStatus: lead.patient?.maritalStatus ?? null,
        last4DigitsOfSSN: lead.patient?.last4DigitsOfSSN ?? null,
        email: lead.patient?.email ?? null,
        phone: lead.patient?.phone ?? null,
        dateOfBirth: lead.patient?.dateOfBirth ?? null,
        address: lead.patient?.address ?? null,
        city: lead.patient?.city ?? null,
        state: lead.patient?.state ?? null,
        zipCode: lead.patient?.zipCode ?? null
      },
      createdAt: lead.createdAt,
      updatedAt: lead.updatedAt
    }));

    return {
      leads: formattedLeads,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(count / limit),
        totalItems: count,
        itemsPerPage: limit
      }
    };
  }
}
