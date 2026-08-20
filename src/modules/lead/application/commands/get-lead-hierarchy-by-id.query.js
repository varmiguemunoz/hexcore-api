import { LeadEntity } from '../../domain/lead.entity.js';

export class GetLeadHierarchyByIdQuery {
  constructor({ leadRepo }) {
    this._leadRepo = leadRepo;
  }

  async execute({ leadId, organizationId }) {
    const lead = await this._leadRepo.findLeadHierarchyById(leadId, organizationId);
    LeadEntity.assertExists(lead);

    const patient = lead.patient;

    // `assignedIntakeCoordinator` is the relation name in the Prisma include
    const assignedCoordinator = lead.assignedIntakeCoordinator;
    const assignedToName = assignedCoordinator
      ? `${assignedCoordinator.firstName || ''} ${assignedCoordinator.lastName || ''}`.trim()
      : null;

    return {
      leadInformation: {
        id: lead.id,

        // Assignment
        assignedIntakeCoordinatorId: lead.assignedIntakeCoordinatorId,
        assignedToName,

        // Status — relation object with code/name/color
        statusId: lead.statusId,
        statusCode: lead.status?.code ?? null,
        statusName: lead.status?.name ?? null,
        statusColor: lead.status?.color ?? null,

        // Referral — FK integers + partner relation
        sourceId: lead.sourceId,
        marketingChannelId: lead.marketingChannelId,
        referralPartnerId: lead.referralPartnerId,
        referralPartner: lead.referralPartner
          ? {
              id: lead.referralPartner.id,
              organizationName: lead.referralPartner.organizationName,
              partnerType: lead.referralPartner.partnerType,
              mainPhone: lead.referralPartner.mainPhone,
              generalEmail: lead.referralPartner.generalEmail
            }
          : null,

        // Attorney
        attorneyPartnerId: lead.attorneyPartnerId,
        attorneyPartner: lead.attorneyPartner
          ? {
              id: lead.attorneyPartner.id,
              organizationName: lead.attorneyPartner.organizationName,
              partnerType: lead.attorneyPartner.partnerType,
              mainPhone: lead.attorneyPartner.mainPhone,
              generalEmail: lead.attorneyPartner.generalEmail
            }
          : null,

        // Legal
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
        id: patient?.id ?? null,
        firstName: patient?.firstName ?? null,
        middleName: patient?.middleName ?? null,
        lastName: patient?.lastName ?? null,
        preferredContact: patient?.preferredContact ?? null,
        preferredLanguage: patient?.preferredLanguage ?? null,
        emergencyContactName: patient?.emergencyContactName ?? null,
        emergencyContactPhone: patient?.emergencyContactPhone ?? null,
        emergencyContactRelation: patient?.emergencyContactRelation ?? null,
        gender: patient?.gender ?? null,
        maritalStatus: patient?.maritalStatus ?? null,
        last4DigitsOfSSN: patient?.last4DigitsOfSSN ?? null,
        email: patient?.email ?? null,
        phone: patient?.phone ?? null,
        dateOfBirth: patient?.dateOfBirth ?? null,
        address: patient?.address ?? null,
        city: patient?.city ?? null,
        state: patient?.state ?? null,
        zipCode: patient?.zipCode ?? null
      },
      organizationInformation: {
        id: lead.organization?.id ?? null,
        companyName: lead.organization?.companyName ?? null,
        email: lead.organization?.email ?? null,
        phone: lead.organization?.phone ?? null,
        address: lead.organization?.address ?? null,
        city: lead.organization?.city ?? null,
        state: lead.organization?.state ?? null,
        zipCode: lead.organization?.zipCode ?? null,
        taxId: lead.organization?.taxId ?? null,
        website: lead.organization?.website ?? null,
        legalName: lead.organization?.legalName ?? null,
        currency: lead.organization?.currency ?? null,
        timezone: lead.organization?.timezone ?? null,
        businessType: lead.organization?.businessType ?? null
      }
    };
  }
}
