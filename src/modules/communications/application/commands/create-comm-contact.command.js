import { CommunicationsContact } from '../../domain/entities/communications-contact.entity.js';

export class CreateCommContactCommand {
  constructor({ unitOfWork, commRepo }) {
    this._unitOfWork = unitOfWork;
    this._commRepo = commRepo;
  }

  async execute({ organizationId, type, firstName, lastName, email, phone, companyName, tags, notes }) {
    const normalizedEmail = CommunicationsContact.normalizeEmail(email);
    const normalizedPhone = CommunicationsContact.normalizePhone(phone);

    if (normalizedPhone) {
      CommunicationsContact.assertPhoneValid(normalizedPhone);
    }

    if (normalizedEmail) {
      const emailConflict = await this._commRepo.findContactByEmail({
        organizationId,
        email: normalizedEmail
      });
      CommunicationsContact.assertEmailNotConflicting(emailConflict);
    }

    if (normalizedPhone) {
      const phoneConflict = await this._commRepo.findContactByPhone({
        organizationId,
        phone: normalizedPhone
      });
      CommunicationsContact.assertPhoneNotConflicting(phoneConflict);
    }

    return this._unitOfWork.run(async (transaction) => {
      return this._commRepo.createContact(
        {
          organizationId,
          type: type ?? 'individual',
          firstName,
          lastName,
          email: normalizedEmail,
          phone: normalizedPhone,
          companyName,
          tags,
          notes,
          createdFrom: 'communications'
        },
        { transaction }
      );
    });
  }
}
