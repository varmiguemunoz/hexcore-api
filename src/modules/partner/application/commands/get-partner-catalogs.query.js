export class GetPartnerCatalogsQuery {
  constructor({ partnerRepo }) {
    this._repo = partnerRepo;
  }

  async execute() {
    const [practiceAreas, contactRoles] = await Promise.all([
      this._repo.findActivePracticeAreas(),
      this._repo.findActivePartnerContactRoles()
    ]);

    return { practiceAreas, contactRoles };
  }
}
