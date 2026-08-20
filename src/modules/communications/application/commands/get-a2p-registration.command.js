export class GetA2pRegistrationCommand {
  constructor({ commRepo }) {
    this._commRepo = commRepo;
  }

  async execute({ organizationId }) {
    const reg = await this._commRepo.getA2pRegistration({ organizationId });
    if (!reg) return null;
    return reg.toJSON();
  }
}
