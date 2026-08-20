export class GetAllPermissionsQuery {
  constructor({ permissionRepo }) {
    this._permissionRepo = permissionRepo;
  }

  async execute() {
    // `active: true` removed — Permission does not have this field; handled in repository
    const permissions = await this._permissionRepo.findAllPermissions({});
    return permissions;
  }
}
