import { OrganizationEvents } from '../../domain/organization.events.js';
import { RBAC_ROLE_DEFINITIONS, RBAC_ROLE_OWNER } from '../../../../shared/constants/rbac.roles.js';
import { getPermissionKeysForRole } from '../../../../shared/constants/rbac.role-permission-bundles.js';

export class CreateOrganizationCommand {
  constructor({ organizationRepo, redisClient, eventBus, unitOfWork }) {
    this._organizationRepo = organizationRepo;
    this._redis = redisClient;
    this._eventBus = eventBus;
    this._unitOfWork = unitOfWork;
  }

  async execute({ name, description, ownerId, sessionKey }) {
    const allPermissions = await this._organizationRepo.findAllPermissions({});
    const permissionIdByKey = new Map(allPermissions.map((permission) => [permission.key, permission.id]));

    const { org: createdOrg, ownerRole } = await this._unitOfWork.run(async (transaction) => {
      const org = await this._organizationRepo.create(
        {
          name,
          description,
          ownerId
        },
        { transaction }
      );

      const rolesByKey = new Map();

      for (const definition of RBAC_ROLE_DEFINITIONS) {
        const role = await this._organizationRepo.createRole(
          {
            name: definition.key,
            description: definition.description,
            isDefault: definition.key === 'member',
            organizationId: org.id,
            createdBy: ownerId
          },
          { transaction }
        );

        rolesByKey.set(definition.key, role);

        const permissionAssignments = getPermissionKeysForRole(definition.key)
          .map((permissionKey) => permissionIdByKey.get(permissionKey))
          .filter(Boolean)
          .map((permissionId) => ({
            roleId: role.id,
            permissionId,
            grantedBy: ownerId
          }));

        if (permissionAssignments.length > 0) {
          await this._organizationRepo.bulkCreateRolePermissions(permissionAssignments, { transaction });
        }
      }

      const role = rolesByKey.get(RBAC_ROLE_OWNER);

      await this._organizationRepo.createOrgUser(
        {
          organizationId: org.id,
          userId: ownerId,
          roleId: role.id,
          inviteStatus: 'accepted'
        },
        { transaction }
      );

      return { org, ownerRole: role };
    });

    if (sessionKey) {
      const existingRaw = await this._redis.get(sessionKey);
      const existingData = existingRaw ? JSON.parse(existingRaw) : {};

      await this._redis.set(
        sessionKey,
        JSON.stringify({
          ...existingData,
          organizationId: createdOrg.id,
          roleId: ownerRole.id,
          roleKey: RBAC_ROLE_OWNER,
          roleLabel: 'owner',
          permissions: getPermissionKeysForRole(RBAC_ROLE_OWNER)
        }),
        'EX',
        86400
      );
    }

    await this._eventBus.publish(OrganizationEvents.organizationCreated(createdOrg));

    return createdOrg;
  }
}
