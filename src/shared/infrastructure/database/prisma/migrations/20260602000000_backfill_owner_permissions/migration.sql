INSERT INTO "permissions" ("key", "name", "module", "description", "risk_level", "display_order", "system_locked", "created_at", "updated_at")
VALUES
  ('view_soap_notes',       'View SOAP Notes',          'cases',  'View SOAP notes for a case',                                                              'low',    0, true, NOW(), NOW()),
  ('manage_soap_notes',     'Manage SOAP Notes',        'cases',  'Create, update, finalize and amend SOAP notes',                                           'low',    0, true, NOW(), NOW()),
  ('view_referrals',        'View Referrals',           'cases',  'View medical referral orders for a case',                                                 'low',    0, true, NOW(), NOW()),
  ('manage_referrals',      'Manage Referrals',         'cases',  'Create, update, send and amend medical referral orders',                                  'low',    0, true, NOW(), NOW()),
  ('approve_lien_reductions','Approve Lien Reductions', 'cases',  'Approve lien negotiation settlements respecting the minimum reduction guardrail',         'high',   0, true, NOW(), NOW()),
  ('view_lien_forecast',    'View Lien Forecast',       'cases',  'View lien settlement forecast analytics',                                                 'low',    0, true, NOW(), NOW()),
  ('view_walkin_queue',     'View Walk-in Queue',       'walkin', 'View walk-in check-in queue',                                                             'low',    0, true, NOW(), NOW()),
  ('manage_walkin_queue',   'Manage Walk-in Queue',     'walkin', 'Call, complete, cancel, no-show, assign patient and create lead from walk-in entries',    'low',    0, true, NOW(), NOW()),
  ('manage_walkin_devices', 'Manage Walk-in Devices',   'walkin', 'Create, list and revoke walk-in iPad devices',                                            'medium', 0, true, NOW(), NOW())
ON CONFLICT ("key") DO NOTHING;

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
  AND p."key" IN (
    'view_soap_notes',
    'manage_soap_notes',
    'view_referrals',
    'manage_referrals',
    'approve_lien_reductions',
    'view_lien_forecast',
    'view_walkin_queue',
    'manage_walkin_queue',
    'manage_walkin_devices'
  )
ON CONFLICT ("role_id", "permission_id") DO NOTHING;
