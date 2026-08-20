export class SearchExistingContactsCommand {
  constructor({ leadContactRepo }) {
    this._repo = leadContactRepo;
  }

  async execute({ organizationId, email, phone, type }) {
    const contacts = await this._repo.searchExistingContacts({ organizationId, email, phone, type });
    return {
      personalContact: contacts.find((c) => c.type === 'personal') || null,
      referralContact: contacts.find((c) => c.type === 'business') || null
    };
  }
}
