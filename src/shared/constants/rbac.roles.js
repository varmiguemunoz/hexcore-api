export const RBAC_ROLE_OWNER = 'owner';
export const RBAC_ROLE_MANAGER = 'manager';
export const RBAC_ROLE_MEMBER = 'member';
export const RBAC_ROLE_VIEWER = 'viewer';

export const RBAC_ROLE_KEYS = [RBAC_ROLE_OWNER, RBAC_ROLE_MANAGER, RBAC_ROLE_MEMBER, RBAC_ROLE_VIEWER];

export const RBAC_ROLE_DEFINITIONS = [
  {
    key: RBAC_ROLE_OWNER,
    name: RBAC_ROLE_OWNER,
    label: 'owner',
    description: 'Highest authority with complete access and ownership controls.',
    rank: 4,
    legacyAliases: ['owner', 'admin']
  },
  {
    key: RBAC_ROLE_MANAGER,
    name: RBAC_ROLE_MANAGER,
    label: 'manager',
    description: 'Operationally broad access except ownership-level destructive controls.',
    rank: 3,
    legacyAliases: ['manager']
  },
  {
    key: RBAC_ROLE_MEMBER,
    name: RBAC_ROLE_MEMBER,
    label: 'member',
    description: 'Can create and update operational data but cannot access system configuration.',
    rank: 2,
    legacyAliases: ['member', 'case manager', 'lead coordinator']
  },
  {
    key: RBAC_ROLE_VIEWER,
    name: RBAC_ROLE_VIEWER,
    label: 'viewer',
    description: 'Read-only access to data and reports.',
    rank: 1,
    legacyAliases: ['viewer', 'read-only', 'readonly']
  }
];

const ROLE_BY_KEY = new Map(RBAC_ROLE_DEFINITIONS.map((role) => [role.key, role]));

export function isCanonicalRoleKey(roleKey) {
  return ROLE_BY_KEY.has(String(roleKey || '').toLowerCase());
}

export function getRoleDefinitionByKey(roleKey) {
  return ROLE_BY_KEY.get(String(roleKey || '').toLowerCase()) || null;
}

export function getRoleLabelByKey(roleKey) {
  return getRoleDefinitionByKey(roleKey)?.label || null;
}

export function normalizeRoleKey(rawValue) {
  const value = String(rawValue || '')
    .trim()
    .toLowerCase();
  if (!value) return null;

  if (ROLE_BY_KEY.has(value)) return value;

  for (const role of RBAC_ROLE_DEFINITIONS) {
    if (role.legacyAliases.includes(value)) return role.key;
  }

  if (value === 'owner') return RBAC_ROLE_OWNER;
  if (value === 'admin') return RBAC_ROLE_OWNER;
  if (value === 'manager') return RBAC_ROLE_MANAGER;
  if (value === 'member') return RBAC_ROLE_MEMBER;
  if (value === 'viewer') return RBAC_ROLE_VIEWER;

  return null;
}

export function mapLegacyRoleToCanonical(rawRole, fallbackKey = RBAC_ROLE_MEMBER) {
  return normalizeRoleKey(rawRole) || fallbackKey;
}

export function canonicalRoleKeyToLegacyUserRole(roleKey) {
  const normalized = normalizeRoleKey(roleKey);
  if (normalized === RBAC_ROLE_OWNER) return RBAC_ROLE_OWNER;
  if (normalized === RBAC_ROLE_MANAGER) return RBAC_ROLE_MANAGER;
  if (normalized === RBAC_ROLE_MEMBER) return RBAC_ROLE_MEMBER;
  return RBAC_ROLE_VIEWER;
}

export function isOwnerRole(roleKey) {
  return normalizeRoleKey(roleKey) === RBAC_ROLE_OWNER;
}

export function isManagerOrAbove(roleKey) {
  const key = normalizeRoleKey(roleKey);
  return key === RBAC_ROLE_OWNER || key === RBAC_ROLE_MANAGER;
}

export function compareRolePriority(aRoleKey, bRoleKey) {
  const a = getRoleDefinitionByKey(aRoleKey);
  const b = getRoleDefinitionByKey(bRoleKey);
  return (a?.rank || 0) - (b?.rank || 0);
}
