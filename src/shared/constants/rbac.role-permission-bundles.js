import { defaultPermissions } from './permissions.js';
import { RBAC_ROLE_MANAGER, RBAC_ROLE_MEMBER, RBAC_ROLE_OWNER, RBAC_ROLE_VIEWER } from './rbac.roles.js';

const ALL_PERMISSION_KEYS = defaultPermissions.map((permission) => permission.key);

const OWNER_ONLY_PERMISSION_KEYS = [
  'delete_organization',
  'create_role',
  'update_role',
  'delete_role',
  'assign_permission',
  'revoke_permission',
  'approve_lien_reductions',
  'view_lien_forecast'
];

const OWNER_ONLY_KEY_SET = new Set(OWNER_ONLY_PERMISSION_KEYS);

const READ_ONLY_PERMISSION_KEYS = ALL_PERMISSION_KEYS.filter(
  (key) =>
    !OWNER_ONLY_KEY_SET.has(key) &&
    (key.startsWith('view_') ||
      key === 'global_search' ||
      key === 'search_lead_contacts' ||
      key === 'search_communications' ||
      key === 'validate_email' ||
      key === 'validate_phone')
);

const MUTATION_PERMISSION_KEYS_FOR_MEMBER = [
  'create_lead',
  'update_lead',
  'update_lead_status',
  'convert_lead',
  'update_lead_patient',
  'update_lead_intake',
  'create_case',
  'update_case',
  'update_case_details',
  'update_case_treatment',
  'update_case_status',
  'update_case_financial',
  'update_case_patient',
  'delete_case',
  'archive_case',
  'restore_case',
  'add_case_note',
  'create_contact',
  'update_contact',
  'add_contact_interaction',
  'create_company',
  'update_company',
  'update_company_status',
  'add_company_interaction',
  'create_partner',
  'update_partner',
  'update_partner_organization',
  'update_partner_contact',
  'update_partner_profile',
  'create_clinic',
  'update_clinic',
  'update_clinic_status',
  'update_clinic_provider',
  'update_clinic_location',
  'update_clinic_practice_areas',
  'upload_file',
  'mark_all_notifications_read',
  'update_notifications',
  'register_notification_token',
  'send_message',
  'search_communications',
  'create_comm_contact',
  'update_comm_contact',
  'manage_comm_conversations',
  'add_conv_note',
  'make_call'
];

const MANAGER_DENY_KEYS = new Set(OWNER_ONLY_PERMISSION_KEYS);
const MEMBER_ALLOW_KEYS = new Set([...READ_ONLY_PERMISSION_KEYS, ...MUTATION_PERMISSION_KEYS_FOR_MEMBER]);
const VIEWER_ALLOW_KEYS = new Set([
  ...READ_ONLY_PERMISSION_KEYS,
  'view_activity_types',
  'view_system_info',
  'view_user_roles',
  'view_user_departments'
]);

export function getPermissionKeysForRole(roleKey) {
  if (roleKey === RBAC_ROLE_OWNER) return [...ALL_PERMISSION_KEYS];

  if (roleKey === RBAC_ROLE_MANAGER) {
    return ALL_PERMISSION_KEYS.filter((key) => !MANAGER_DENY_KEYS.has(key));
  }

  if (roleKey === RBAC_ROLE_MEMBER) {
    return ALL_PERMISSION_KEYS.filter(
      (key) => MEMBER_ALLOW_KEYS.has(key) && (!key.startsWith('delete_') || key === 'delete_case')
    );
  }

  if (roleKey === RBAC_ROLE_VIEWER) {
    return ALL_PERMISSION_KEYS.filter((key) => VIEWER_ALLOW_KEYS.has(key));
  }

  return [];
}

export function getAllPermissionKeys() {
  return [...ALL_PERMISSION_KEYS];
}
