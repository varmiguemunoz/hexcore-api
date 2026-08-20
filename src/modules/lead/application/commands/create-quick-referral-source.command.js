export class CreateQuickReferralSourceCommand {
  constructor({ leadContactRepo, leadActivityRepo, unitOfWork }) {
    this._leadContactRepo = leadContactRepo;
    this._leadActivityRepo = leadActivityRepo;
    this._unitOfWork = unitOfWork;
  }

  async execute({
    organizationId,
    createdBy,
    contactName,
    type,
    companyName,
    phone = '000-000-0000',
    email,
    specialty
  }) {
    return this._unitOfWork.run(async (transaction) => {
      const finalEmail = email || `contact@${companyName.toLowerCase().replace(/\s+/g, '')}.com`;
      const businessContact = await this._leadContactRepo.createContact(
        {
          organizationId,
          type: 'business',
          companyName,
          companyType: type,
          contactPersonName: contactName,
          email: finalEmail,
          phone,
          specialties: specialty,
          createdFrom: 'manual'
        },
        { transaction }
      );
      await this._leadActivityRepo.logActivity(
        {
          organizationId,
          action: 'contact_created',
          description: `Quick referral source "${companyName}" created`,
          entityType: 'contact',
          entityId: businessContact.id,
          userId: createdBy
        },
        { transaction }
      );

      return {
        referralSource: {
          id: businessContact.id,
          name: businessContact.companyName,
          type: businessContact.companyType,
          contactPerson: businessContact.contactPersonName,
          phone: businessContact.phone,
          email: businessContact.email
        },
        businessContact: {
          id: businessContact.id,
          companyName: businessContact.companyName,
          type: businessContact.companyType
        }
      };
    });
  }
}
