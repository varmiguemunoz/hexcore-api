import { AuthEvents } from '../../domain/auth.events.js';
import { AuthResponseMapper } from '../auth.response-mapper.js';
import { UserAlreadyRegisteredError } from '../../domain/auth.errors.js';
import { RBAC_ROLE_DEFINITIONS, RBAC_ROLE_OWNER } from '../../../../shared/constants/rbac.roles.js';
import { getPermissionKeysForRole } from '../../../../shared/constants/rbac.role-permission-bundles.js';

export class CompanySetupCommand {
  constructor({
    authRepository,
    organizationRepository,
    roleRepository,
    permissionRepository,
    identityProvider,
    appLogger,
    toSafeError,
    eventBus,
    unitOfWork
  }) {
    this._authRepository = authRepository;
    this._organizationRepository = organizationRepository;
    this._roleRepository = roleRepository;
    this._permissionRepository = permissionRepository;
    this._identityProvider = identityProvider;
    this._appLogger = appLogger;
    this._toSafeError = toSafeError;
    this._unitOfWork = unitOfWork;
    this._eventBus = eventBus;
  }

  async execute({ companyName, email, adminFirstName, adminLastName, adminEmail, password }) {
    const normalizedCompanyEmail = email.toLowerCase().trim();
    const normalizedAdminEmail = adminEmail.toLowerCase().trim();

    // 1. Resolve both sources in parallel — same pattern as LoginCommand.
    const [dbUser, cognitoProfile] = await Promise.all([
      this._authRepository.findByEmail(normalizedAdminEmail),
      this._identityProvider.findUserByEmail(normalizedAdminEmail)
    ]);

    // 2. Any combination that means "already registered" → early exit, no DB writes.
    if (dbUser || cognitoProfile) {
      throw new UserAlreadyRegisteredError();
    }

    const fullName = `${adminFirstName} ${adminLastName}`.trim();

    const response = await this._unitOfWork.run(async (transaction) => {
      const user = await this._authRepository.create(
        {
          cognitoUserId: null,
          firstName: adminFirstName,
          lastName: adminLastName,
          email: normalizedAdminEmail,
          phone: null
        },
        { transaction }
      );

      const organization = await this._organizationRepository.create(
        {
          name: companyName,
          email: normalizedCompanyEmail,
          phone: null,
          address: null,
          state: null,
          zipCode: null,
          ownerId: user.id
        },
        { transaction }
      );

      const allPermissions = await this._permissionRepository.findAllPermissions({ transaction });
      const permissionIdByKey = new Map(allPermissions.map((permission) => [permission.key, permission.id]));
      const rolesByKey = new Map();

      for (const definition of RBAC_ROLE_DEFINITIONS) {
        const createdRole = await this._roleRepository.createRole(
          {
            organizationId: organization.id,
            name: definition.key,
            description: definition.description,
            isDefault: definition.key === 'member',
            createdBy: user.id
          },
          { transaction }
        );

        rolesByKey.set(definition.key, createdRole);

        const permissionAssignments = getPermissionKeysForRole(definition.key)
          .map((permissionKey) => permissionIdByKey.get(permissionKey))
          .filter(Boolean)
          .map((permissionId) => ({
            roleId: createdRole.id,
            permissionId,
            grantedBy: user.id
          }));

        if (permissionAssignments.length > 0) {
          await this._roleRepository.rolePermissionBulkCreate(permissionAssignments, { transaction });
        }
      }

      const ownerRole = rolesByKey.get(RBAC_ROLE_OWNER);
      if (!ownerRole) throw new Error('Owner role was not created during company setup');

      const organizationUser = await this._organizationRepository.createOrgUser(
        {
          organizationId: organization.id,
          userId: user.id,
          roleId: ownerRole.id,
          inviteStatus: 'accepted',
          invitedBy: user.id
        },
        { transaction }
      );

      return {
        user,
        organization,
        ownerRole,
        roleIds: [...rolesByKey.values()].map((role) => role.id),
        organizationUser
      };
    });

    try {
      const { cognitoUserId } = await this._identityProvider.signUpUser(
        normalizedAdminEmail,
        fullName,
        adminFirstName,
        adminLastName,
        RBAC_ROLE_OWNER,
        'Administration',
        password,
        companyName
      );

      await this._authRepository.updateUser({ id: response.user.id }, { cognitoUserId });

      const [user, organization] = await Promise.all([
        this._authRepository.findById(response.user.id),
        this._organizationRepository.findById(response.organization.id)
      ]);

      await this._eventBus.publish(AuthEvents.companySetup(user, organization));

      return AuthResponseMapper.toCompanySetupResponse(user, organization);
    } catch (error) {
      this._appLogger.error('Company setup failed after DB provisioning, starting cleanup', {
        operation: 'app.error',
        error: this._toSafeError(error)
      });

      try {
        await this._unitOfWork.run(async (transaction) => {
          for (const roleId of response.roleIds || []) {
            await this._roleRepository.deleteRolePermissions({ roleId }, { transaction });
          }
          await this._organizationRepository.deleteOrganizationUsers(
            { organizationId: response.organization.id },
            { transaction }
          );
          await this._roleRepository.deleteRole({ organizationId: response.organization.id }, { transaction });
          await this._organizationRepository.deleteOrganization({ id: response.organization.id }, { transaction });
          await this._authRepository.deleteUser({ id: response.user.id }, { transaction });
        });
      } catch (cleanupError) {
        this._appLogger.error('Company setup cleanup failed', {
          operation: 'app.error',
          error: this._toSafeError(cleanupError)
        });
      }
      await this._identityProvider.deleteUnverifiedUserByEmail(normalizedAdminEmail);
      throw error;
    }
  }
}
