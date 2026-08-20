export class SearchContactsCommand {
  constructor({ contactRepo }) {
    this._contactRepo = contactRepo;
  }

  async execute({ organizationId, email, phone, name, type, limit = 10 }) {
    return this._contactRepo.searchContacts({ organizationId, email, phone, name, type, limit });
  }
}
