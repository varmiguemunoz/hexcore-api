INSERT INTO "permissions" ("key", "name", "module", "description", "risk_level", "display_order", "system_locked", "created_at", "updated_at")
VALUES
  ('view_communications',      'View Communications',      'communications', 'View conversations and messages',                       'low',    0, true, NOW(), NOW()),
  ('send_message',             'Send Message',             'communications', 'Send SMS and email messages',                           'low',    0, true, NOW(), NOW()),
  ('search_communications',    'Search Communications',    'communications', 'Search conversations and messages',                     'low',    0, true, NOW(), NOW()),
  ('view_comm_contacts',       'View Comm Contacts',       'communications', 'View communication contacts',                           'low',    0, true, NOW(), NOW()),
  ('create_comm_contact',      'Create Comm Contact',      'communications', 'Create communication contacts',                         'low',    0, true, NOW(), NOW()),
  ('update_comm_contact',      'Update Comm Contact',      'communications', 'Update communication contacts',                         'low',    0, true, NOW(), NOW()),
  ('manage_comm_conversations','Manage Comm Conversations','communications', 'Update conversation status and tags',                   'low',    0, true, NOW(), NOW()),
  ('add_conv_note',            'Add Conversation Note',    'communications', 'Add internal notes to conversations',                   'low',    0, true, NOW(), NOW()),
  ('make_call',                'Make Call',                'communications', 'Initiate outbound calls',                               'medium', 0, true, NOW(), NOW()),
  ('manage_a2p_registration',  'Manage A2P Registration',  'communications', 'Manage A2P 10DLC registration and phone number',        'medium', 0, true, NOW(), NOW())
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
ON CONFLICT ("role_id", "permission_id") DO NOTHING;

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
