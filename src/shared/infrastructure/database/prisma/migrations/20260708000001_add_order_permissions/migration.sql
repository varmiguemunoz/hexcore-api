-- ─────────────────────────────────────────────────────────────────────────────
-- Migration: 20260708000001_add_order_permissions
-- Description: Insert order module permissions and backfill owner / manager roles
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Insert order permissions
INSERT INTO "permissions" ("key", "name", "module", "description", "risk_level", "display_order", "system_locked", "created_at", "updated_at")
VALUES
  ('view_orders',         'View Orders',         'orders', 'View medical orders',                  'low',    0, true, NOW(), NOW()),
  ('create_order',        'Create Order',        'orders', 'Create a new medical order',           'low',    0, true, NOW(), NOW()),
  ('update_order',        'Update Order',        'orders', 'Update an existing medical order',     'low',    0, true, NOW(), NOW()),
  ('update_order_status', 'Update Order Status', 'orders', 'Change the status of a medical order', 'low',    0, true, NOW(), NOW()),
  ('delete_order',        'Delete Order',        'orders', 'Delete a medical order',               'medium', 0, true, NOW(), NOW())
ON CONFLICT ("key") DO NOTHING;

-- 2. Grant ALL permissions to every owner role across all organizations
INSERT INTO "role_permissions" ("role_id", "permission_id", "granted_by", "created_at", "updated_at")
SELECT
  r."id",
  p."id",
  NULL,
  NOW(),
  NOW()
FROM "roles" r
CROSS JOIN "permissions" p
WHERE r."name" = 'owner'
  AND r."deleted_at" IS NULL
ON CONFLICT ("role_id", "permission_id") DO NOTHING;

-- 3. Grant all non-restricted permissions to every manager role across all organizations
INSERT INTO "role_permissions" ("role_id", "permission_id", "granted_by", "created_at", "updated_at")
SELECT
  r."id",
  p."id",
  NULL,
  NOW(),
  NOW()
FROM "roles" r
CROSS JOIN "permissions" p
WHERE r."name" = 'manager'
  AND r."deleted_at" IS NULL
  AND p."key" NOT IN (
    'delete_organization',
    'create_role',
    'update_role',
    'delete_role',
    'assign_permission',
    'revoke_permission',
    'approve_lien_reductions',
    'view_lien_forecast'
  )
ON CONFLICT ("role_id", "permission_id") DO NOTHING;
