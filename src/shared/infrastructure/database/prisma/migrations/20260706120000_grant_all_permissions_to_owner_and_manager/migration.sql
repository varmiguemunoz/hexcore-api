-- Grant all permissions to owner and manager roles across all organizations.
--
-- Context: new permissions (especially communications/A2P) were added after many
-- organizations were already created, so their existing roles never received them.
--
-- This migration is fully idempotent (ON CONFLICT DO NOTHING).
--
-- Step 1 — Ensure every permission exists in the permissions table.
-- Step 2 — Grant ALL permissions to every owner role.
-- Step 3 — Grant all non-owner-only permissions to every manager role.

-- ─── Step 1: Upsert all permissions ──────────────────────────────────────────

INSERT INTO permissions (key, name, module, description, created_at, updated_at)
VALUES
  -- Organizations
  ('create_organization',          'Create Organization',          'organizations',       'Create organization records',                                                          NOW(), NOW()),
  ('update_organization',          'Update Organization',          'organizations',       'Update organization records',                                                          NOW(), NOW()),
  ('delete_organization',          'Delete Organization',          'organizations',       'Delete/deactivate organization records',                                               NOW(), NOW()),
  ('view_organization_settings',   'View Organization Settings',   'organizations',       'View organization settings and profile',                                               NOW(), NOW()),
  ('update_organization_settings', 'Update Organization Settings', 'organizations',       'Update organization settings and profile',                                             NOW(), NOW()),

  -- Organization users
  ('view_users',                   'View Users',                   'organization_users',  'View organization users',                                                              NOW(), NOW()),
  ('create_user',                  'Create User',                  'organization_users',  'Create/invite organization users',                                                     NOW(), NOW()),
  ('update_user',                  'Update User',                  'organization_users',  'Update organization users',                                                            NOW(), NOW()),
  ('delete_user',                  'Delete User',                  'organization_users',  'Delete/deactivate organization users',                                                 NOW(), NOW()),
  ('update_user_status',           'Update User Status',           'organization_users',  'Update organization user status',                                                      NOW(), NOW()),
  ('resend_user_invitation',       'Resend User Invitation',       'organization_users',  'Resend user invitation',                                                               NOW(), NOW()),
  ('view_user_roles',              'View User Roles',              'organization_users',  'View available user roles',                                                            NOW(), NOW()),
  ('view_user_departments',        'View User Departments',        'organization_users',  'View available user departments',                                                      NOW(), NOW()),
  ('invite_organization_user',     'Invite Organization User',     'organization_users',  'Invite organization users',                                                            NOW(), NOW()),
  ('remove_organization_user',     'Remove Organization User',     'organization_users',  'Remove organization users',                                                            NOW(), NOW()),
  ('update_organization_user_role','Update Organization User Role','organization_users',  'Update role assignments for organization users',                                       NOW(), NOW()),

  -- Roles
  ('view_roles',                   'View Roles',                   'roles',               'View roles',                                                                           NOW(), NOW()),
  ('create_role',                  'Create Role',                  'roles',               'Create roles',                                                                         NOW(), NOW()),
  ('view_role',                    'View Role',                    'roles',               'View role details',                                                                    NOW(), NOW()),
  ('update_role',                  'Update Role',                  'roles',               'Update roles',                                                                         NOW(), NOW()),
  ('delete_role',                  'Delete Role',                  'roles',               'Delete/deactivate roles',                                                              NOW(), NOW()),

  -- Permissions
  ('view_permissions',             'View Permissions',             'permissions',         'View permissions',                                                                     NOW(), NOW()),
  ('assign_permission',            'Assign Permission',            'permissions',         'Assign permissions to roles',                                                          NOW(), NOW()),
  ('revoke_permission',            'Revoke Permission',            'permissions',         'Revoke permissions from roles',                                                        NOW(), NOW()),
  ('check_permission_access',      'Check Permission Access',      'permissions',         'Check access matrix for role/resource',                                                NOW(), NOW()),

  -- Leads
  ('view_leads',                   'View Leads',                   'leads',               'View leads',                                                                           NOW(), NOW()),
  ('create_lead',                  'Create Lead',                  'leads',               'Create leads',                                                                         NOW(), NOW()),
  ('update_lead',                  'Update Lead',                  'leads',               'Update lead details',                                                                  NOW(), NOW()),
  ('delete_lead',                  'Delete Lead',                  'leads',               'Delete/deactivate leads',                                                              NOW(), NOW()),
  ('update_lead_status',           'Update Lead Status',           'leads',               'Update lead status',                                                                   NOW(), NOW()),
  ('convert_lead',                 'Convert Lead',                 'leads',               'Convert lead to case',                                                                 NOW(), NOW()),
  ('update_lead_patient',          'Update Lead Patient',          'leads',               'Update lead patient section',                                                          NOW(), NOW()),
  ('update_lead_intake',           'Update Lead Intake',           'leads',               'Update lead intake section',                                                           NOW(), NOW()),
  ('view_lead_hierarchy',          'View Lead Hierarchy',          'leads',               'View lead hierarchy',                                                                  NOW(), NOW()),
  ('search_lead_contacts',         'Search Lead Contacts',         'leads',               'Search contacts while creating/updating leads',                                        NOW(), NOW()),
  ('create_quick_referral_source', 'Create Quick Referral Source', 'leads',               'Create quick referral source',                                                         NOW(), NOW()),
  ('view_lead_sources',            'View Lead Sources',            'leads',               'View lead source catalogs',                                                            NOW(), NOW()),

  -- Cases
  ('view_cases',                   'View Cases',                   'cases',               'View cases',                                                                           NOW(), NOW()),
  ('create_case',                  'Create Case',                  'cases',               'Create cases',                                                                         NOW(), NOW()),
  ('update_case',                  'Update Case',                  'cases',               'Update cases',                                                                         NOW(), NOW()),
  ('update_case_details',          'Update Case Details',          'cases',               'Update case details section',                                                          NOW(), NOW()),
  ('update_case_treatment',        'Update Case Treatment',        'cases',               'Update case treatment section',                                                        NOW(), NOW()),
  ('update_case_status',           'Update Case Status',           'cases',               'Update case status section',                                                           NOW(), NOW()),
  ('update_case_financial',        'Update Case Financial',        'cases',               'Update case financial section',                                                        NOW(), NOW()),
  ('update_case_patient',          'Update Case Patient',          'cases',               'Update case patient section',                                                          NOW(), NOW()),
  ('delete_case',                  'Delete Case',                  'cases',               'Delete case permanently',                                                              NOW(), NOW()),
  ('archive_case',                 'Archive Case',                 'cases',               'Archive case',                                                                         NOW(), NOW()),
  ('restore_case',                 'Restore Case',                 'cases',               'Restore archived case',                                                                NOW(), NOW()),
  ('add_case_note',                'Add Case Note',                'cases',               'Add notes to case',                                                                    NOW(), NOW()),
  ('view_case_hierarchy',          'View Case Hierarchy',          'cases',               'View case hierarchy',                                                                  NOW(), NOW()),
  ('view_case_types',              'View Case Types',              'cases',               'View case type catalogs',                                                              NOW(), NOW()),
  ('view_soap_notes',              'View SOAP Notes',              'cases',               'View SOAP notes for a case',                                                           NOW(), NOW()),
  ('manage_soap_notes',            'Manage SOAP Notes',            'cases',               'Create, update, finalize and amend SOAP notes',                                        NOW(), NOW()),
  ('view_referrals',               'View Referrals',               'cases',               'View medical referral orders for a case',                                              NOW(), NOW()),
  ('manage_referrals',             'Manage Referrals',             'cases',               'Create, update, send and amend medical referral orders',                               NOW(), NOW()),
  ('approve_lien_reductions',      'Approve Lien Reductions',      'cases',               'Approve lien negotiation settlements respecting the minimum reduction guardrail',       NOW(), NOW()),
  ('view_lien_forecast',           'View Lien Forecast',           'cases',               'View lien settlement forecast analytics',                                              NOW(), NOW()),

  -- Contacts
  ('view_contacts',                'View Contacts',                'contacts',            'View contacts',                                                                        NOW(), NOW()),
  ('create_contact',               'Create Contact',               'contacts',            'Create contacts',                                                                      NOW(), NOW()),
  ('update_contact',               'Update Contact',               'contacts',            'Update contacts',                                                                      NOW(), NOW()),
  ('delete_contact',               'Delete Contact',               'contacts',            'Delete/deactivate contacts',                                                           NOW(), NOW()),
  ('add_contact_interaction',      'Add Contact Interaction',      'contacts',            'Add contact interactions',                                                             NOW(), NOW()),
  ('view_contact_catalogs',        'View Contact Catalogs',        'contacts',            'View contact lookup catalogs',                                                         NOW(), NOW()),

  -- Companies
  ('view_companies',               'View Companies',               'companies',           'View companies',                                                                       NOW(), NOW()),
  ('create_company',               'Create Company',               'companies',           'Create companies',                                                                     NOW(), NOW()),
  ('update_company',               'Update Company',               'companies',           'Update companies',                                                                     NOW(), NOW()),
  ('delete_company',               'Delete Company',               'companies',           'Delete/deactivate companies',                                                          NOW(), NOW()),
  ('update_company_status',        'Update Company Status',        'companies',           'Update company status',                                                                NOW(), NOW()),
  ('add_company_interaction',      'Add Company Interaction',      'companies',           'Add company interactions',                                                             NOW(), NOW()),
  ('view_company_stats',           'View Company Stats',           'companies',           'View company stats',                                                                   NOW(), NOW()),
  ('view_company_referrals',       'View Company Referrals',       'companies',           'View company referrals',                                                               NOW(), NOW()),
  ('view_company_catalogs',        'View Company Catalogs',        'companies',           'View company catalogs',                                                                NOW(), NOW()),

  -- Partners
  ('view_partners',                'View Partners',                'partners',            'View partners',                                                                        NOW(), NOW()),
  ('create_partner',               'Create Partner',               'partners',            'Create partners',                                                                      NOW(), NOW()),
  ('update_partner',               'Update Partner',               'partners',            'Update partners',                                                                      NOW(), NOW()),
  ('delete_partner',               'Delete Partner',               'partners',            'Delete/deactivate partners',                                                           NOW(), NOW()),
  ('update_partner_organization',  'Update Partner Organization',  'partners',            'Update partner organization section',                                                  NOW(), NOW()),
  ('update_partner_contact',       'Update Partner Contact',       'partners',            'Update partner contact section',                                                       NOW(), NOW()),
  ('update_partner_profile',       'Update Partner Profile',       'partners',            'Update partner profile section',                                                       NOW(), NOW()),
  ('view_partner_hierarchy',       'View Partner Hierarchy',       'partners',            'View partner hierarchy',                                                               NOW(), NOW()),
  ('view_partner_referral_stats',  'View Partner Referral Stats',  'partners',            'View partner referral analytics',                                                      NOW(), NOW()),

  -- Clinics
  ('view_clinics',                 'View Clinics',                 'clinics',             'View clinics',                                                                         NOW(), NOW()),
  ('create_clinic',                'Create Clinic',                'clinics',             'Create clinics',                                                                       NOW(), NOW()),
  ('update_clinic',                'Update Clinic',                'clinics',             'Update clinics',                                                                       NOW(), NOW()),
  ('delete_clinic',                'Delete Clinic',                'clinics',             'Delete/deactivate clinics',                                                            NOW(), NOW()),
  ('update_clinic_status',         'Update Clinic Status',         'clinics',             'Update clinic status',                                                                 NOW(), NOW()),
  ('update_clinic_provider',       'Update Clinic Provider',       'clinics',             'Update clinic provider section',                                                       NOW(), NOW()),
  ('update_clinic_location',       'Update Clinic Location',       'clinics',             'Update clinic location section',                                                       NOW(), NOW()),
  ('update_clinic_practice_areas', 'Update Clinic Practice Areas', 'clinics',             'Update clinic practice areas section',                                                 NOW(), NOW()),

  -- Dashboard
  ('view_dashboard',               'View Dashboard',               'dashboard',           'View dashboard widgets and analytics',                                                 NOW(), NOW()),
  ('export_dashboard',             'Export Dashboard',             'dashboard',           'Export dashboard data',                                                                NOW(), NOW()),

  -- Walk-in
  ('view_walkin_queue',            'View Walk-in Queue',           'walkin',              'View walk-in check-in queue',                                                          NOW(), NOW()),
  ('manage_walkin_queue',          'Manage Walk-in Queue',         'walkin',              'Call, complete, cancel, no-show, assign patient and create lead from walk-in entries', NOW(), NOW()),
  ('manage_walkin_devices',        'Manage Walk-in Devices',       'walkin',              'Create, list and revoke walk-in iPad devices',                                         NOW(), NOW()),

  -- Notifications
  ('view_notifications',           'View Notifications',           'notifications',       'View notifications',                                                                   NOW(), NOW()),
  ('update_notifications',         'Update Notifications',         'notifications',       'Mark notifications as read',                                                           NOW(), NOW()),
  ('register_notification_token',  'Register Notification Token',  'notifications',       'Register/update device token',                                                         NOW(), NOW()),

  -- Common
  ('view_activity_types',          'View Activity Types',          'common',              'View activity type catalog',                                                            NOW(), NOW()),
  ('view_system_info',             'View System Info',             'common',              'View system info',                                                                     NOW(), NOW()),
  ('global_search',                'Global Search',                'common',              'Run global search',                                                                    NOW(), NOW()),
  ('upload_file',                  'Upload File',                  'common',              'Upload files',                                                                         NOW(), NOW()),
  ('delete_file',                  'Delete File',                  'common',              'Delete files',                                                                         NOW(), NOW()),
  ('validate_email',               'Validate Email',               'common',              'Validate email',                                                                       NOW(), NOW()),
  ('validate_phone',               'Validate Phone',               'common',              'Validate phone',                                                                       NOW(), NOW()),
  ('mark_all_notifications_read',  'Mark All Notifications Read',  'common',              'Mark all notifications as read',                                                       NOW(), NOW()),

  -- Communications
  ('view_communications',          'View Communications',          'communications',      'View conversations and messages',                                                      NOW(), NOW()),
  ('send_message',                 'Send Message',                 'communications',      'Send SMS messages',                                                                    NOW(), NOW()),
  ('search_communications',        'Search Communications',        'communications',      'Search conversations and messages',                                                    NOW(), NOW()),
  ('view_comm_contacts',           'View Comm Contacts',           'communications',      'View communication contacts',                                                          NOW(), NOW()),
  ('create_comm_contact',          'Create Comm Contact',          'communications',      'Create communication contacts',                                                        NOW(), NOW()),
  ('update_comm_contact',          'Update Comm Contact',          'communications',      'Update communication contacts',                                                        NOW(), NOW()),
  ('manage_comm_conversations',    'Manage Comm Conversations',    'communications',      'Update conversation status and tags',                                                  NOW(), NOW()),
  ('add_conv_note',                'Add Conversation Note',        'communications',      'Add internal notes to conversations',                                                  NOW(), NOW()),
  ('make_call',                    'Make Call',                    'communications',      'Initiate outbound calls',                                                              NOW(), NOW()),
  ('manage_a2p_registration',      'Manage A2P Registration',      'communications',      'Manage A2P 10DLC registration and phone number',                                       NOW(), NOW())
ON CONFLICT (key) DO NOTHING;

-- ─── Step 2: Grant ALL permissions to owner roles ─────────────────────────────
-- Covers all existing orgs. Skips pairs that already exist.

INSERT INTO role_permissions (role_id, permission_id, created_at, updated_at)
SELECT r.id, p.id, NOW(), NOW()
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'owner'
  AND r.deleted_at IS NULL
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- ─── Step 3: Grant all non-owner-only permissions to manager roles ─────────────
-- Owner-only exclusions: delete_organization, create_role, update_role,
-- delete_role, assign_permission, revoke_permission, approve_lien_reductions,
-- view_lien_forecast

INSERT INTO role_permissions (role_id, permission_id, created_at, updated_at)
SELECT r.id, p.id, NOW(), NOW()
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'manager'
  AND r.deleted_at IS NULL
  AND p.key NOT IN (
    'delete_organization',
    'create_role',
    'update_role',
    'delete_role',
    'assign_permission',
    'revoke_permission',
    'approve_lien_reductions',
    'view_lien_forecast'
  )
ON CONFLICT (role_id, permission_id) DO NOTHING;
