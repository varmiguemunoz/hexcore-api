import {
  RBAC_ROLE_DEFINITIONS,
  getRoleLabelByKey,
  mapLegacyRoleToCanonical
} from '../../../../shared/constants/rbac.roles.js';

const ROLE_PRIORITY = new Map(RBAC_ROLE_DEFINITIONS.map((role) => [role.key, role.rank]));

export class GetUserRolesQuery {
  constructor({ settingsRepo }) {
    this._settingsRepo = settingsRepo;
  }

  async execute({ organizationId }) {
    const roles = await this._settingsRepo.findRoles({
      where: { organizationId }
    });

    return roles
      .map((role) => {
        const roleKey = mapLegacyRoleToCanonical(role.name, null);
        if (!roleKey) return null;

        return {
          id: role.id,
          roleKey,
          value: roleKey,
          role: role.name,
          label: getRoleLabelByKey(roleKey) || role.name,
          description: role.description || null
        };
      })
      .filter(Boolean)
      .sort((a, b) => (ROLE_PRIORITY.get(b.roleKey) || 0) - (ROLE_PRIORITY.get(a.roleKey) || 0));
  }
}
