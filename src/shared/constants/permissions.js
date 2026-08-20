function perm(name, key, module, description) {
  return { name, key, module, description };
}

export const defaultPermissions = [
  // Organizations
  perm('Create Organization', 'create_organization', 'organizations', 'Create organization records'),
  perm('Update Organization', 'update_organization', 'organizations', 'Update organization records'),
  perm('Delete Organization', 'delete_organization', 'organizations', 'Delete/deactivate organization records'),
  perm(
    'View Organization Settings',
    'view_organization_settings',
    'organizations',
    'View organization settings and profile'
  ),
  perm(
    'Update Organization Settings',
    'update_organization_settings',
    'organizations',
    'Update organization settings and profile'
  ),

  // Organization users
  perm('View Users', 'view_users', 'organization_users', 'View organization users'),
  perm('Create User', 'create_user', 'organization_users', 'Create/invite organization users'),
  perm('Update User', 'update_user', 'organization_users', 'Update organization users'),
  perm('Delete User', 'delete_user', 'organization_users', 'Delete/deactivate organization users'),
  perm('Update User Status', 'update_user_status', 'organization_users', 'Update organization user status'),
  perm('Resend User Invitation', 'resend_user_invitation', 'organization_users', 'Resend user invitation'),
  perm('View User Roles', 'view_user_roles', 'organization_users', 'View available user roles'),
  perm('View User Departments', 'view_user_departments', 'organization_users', 'View available user departments'),
  perm('Invite Organization User', 'invite_organization_user', 'organization_users', 'Invite organization users'),
  perm('Remove Organization User', 'remove_organization_user', 'organization_users', 'Remove organization users'),
  perm(
    'Update Organization User Role',
    'update_organization_user_role',
    'organization_users',
    'Update role assignments for organization users'
  ),

  // Roles
  perm('View Roles', 'view_roles', 'roles', 'View roles'),
  perm('Create Role', 'create_role', 'roles', 'Create roles'),
  perm('View Role', 'view_role', 'roles', 'View role details'),
  perm('Update Role', 'update_role', 'roles', 'Update roles'),
  perm('Delete Role', 'delete_role', 'roles', 'Delete/deactivate roles'),

  // Permissions
  perm('View Permissions', 'view_permissions', 'permissions', 'View permissions'),
  perm('Assign Permission', 'assign_permission', 'permissions', 'Assign permissions to roles'),
  perm('Revoke Permission', 'revoke_permission', 'permissions', 'Revoke permissions from roles'),
  perm('Check Permission Access', 'check_permission_access', 'permissions', 'Check access matrix for role/resource'),

  // Leads
  perm('View Leads', 'view_leads', 'leads', 'View leads'),
  perm('Create Lead', 'create_lead', 'leads', 'Create leads'),
  perm('Update Lead', 'update_lead', 'leads', 'Update lead details'),
  perm('Delete Lead', 'delete_lead', 'leads', 'Delete/deactivate leads'),
  perm('Update Lead Status', 'update_lead_status', 'leads', 'Update lead status'),
  perm('Convert Lead', 'convert_lead', 'leads', 'Convert lead to case'),
  perm('Update Lead Patient', 'update_lead_patient', 'leads', 'Update lead patient section'),
  perm('Update Lead Intake', 'update_lead_intake', 'leads', 'Update lead intake section'),
  perm('View Lead Hierarchy', 'view_lead_hierarchy', 'leads', 'View lead hierarchy'),
  perm('Search Lead Contacts', 'search_lead_contacts', 'leads', 'Search contacts while creating/updating leads'),
  perm('Create Quick Referral Source', 'create_quick_referral_source', 'leads', 'Create quick referral source'),
  perm('View Lead Sources', 'view_lead_sources', 'leads', 'View lead source catalogs'),

  // Cases
  perm('View Cases', 'view_cases', 'cases', 'View cases'),
  perm('Create Case', 'create_case', 'cases', 'Create cases'),
  perm('Update Case', 'update_case', 'cases', 'Update cases'),
  perm('Update Case Details', 'update_case_details', 'cases', 'Update case details section'),
  perm('Update Case Treatment', 'update_case_treatment', 'cases', 'Update case treatment section'),
  perm('Update Case Status', 'update_case_status', 'cases', 'Update case status section'),
  perm('Update Case Financial', 'update_case_financial', 'cases', 'Update case financial section'),
  perm('Update Case Patient', 'update_case_patient', 'cases', 'Update case patient section'),
  perm('Delete Case', 'delete_case', 'cases', 'Delete case permanently'),
  perm('Archive Case', 'archive_case', 'cases', 'Archive case'),
  perm('Restore Case', 'restore_case', 'cases', 'Restore archived case'),
  perm('Add Case Note', 'add_case_note', 'cases', 'Add notes to case'),
  perm('View Case Hierarchy', 'view_case_hierarchy', 'cases', 'View case hierarchy'),
  perm('View Case Types', 'view_case_types', 'cases', 'View case type catalogs'),
  perm('View SOAP Notes', 'view_soap_notes', 'cases', 'View SOAP notes for a case'),
  perm('Manage SOAP Notes', 'manage_soap_notes', 'cases', 'Create, update, finalize and amend SOAP notes'),
  perm('View Referrals', 'view_referrals', 'cases', 'View medical referral orders for a case'),
  perm('Manage Referrals', 'manage_referrals', 'cases', 'Create, update, send and amend medical referral orders'),
  perm(
    'Approve Lien Reductions',
    'approve_lien_reductions',
    'cases',
    'Approve lien negotiation settlements respecting the minimum reduction guardrail'
  ),
  perm('View Lien Forecast', 'view_lien_forecast', 'cases', 'View lien settlement forecast analytics'),

  // Contacts
  perm('View Contacts', 'view_contacts', 'contacts', 'View contacts'),
  perm('Create Contact', 'create_contact', 'contacts', 'Create contacts'),
  perm('Update Contact', 'update_contact', 'contacts', 'Update contacts'),
  perm('Delete Contact', 'delete_contact', 'contacts', 'Delete/deactivate contacts'),
  perm('Add Contact Interaction', 'add_contact_interaction', 'contacts', 'Add contact interactions'),
  perm('View Contact Catalogs', 'view_contact_catalogs', 'contacts', 'View contact lookup catalogs'),

  // Companies
  perm('View Companies', 'view_companies', 'companies', 'View companies'),
  perm('Create Company', 'create_company', 'companies', 'Create companies'),
  perm('Update Company', 'update_company', 'companies', 'Update companies'),
  perm('Delete Company', 'delete_company', 'companies', 'Delete/deactivate companies'),
  perm('Update Company Status', 'update_company_status', 'companies', 'Update company status'),
  perm('Add Company Interaction', 'add_company_interaction', 'companies', 'Add company interactions'),
  perm('View Company Stats', 'view_company_stats', 'companies', 'View company stats'),
  perm('View Company Referrals', 'view_company_referrals', 'companies', 'View company referrals'),
  perm('View Company Catalogs', 'view_company_catalogs', 'companies', 'View company catalogs'),

  // Partners
  perm('View Partners', 'view_partners', 'partners', 'View partners'),
  perm('Create Partner', 'create_partner', 'partners', 'Create partners'),
  perm('Update Partner', 'update_partner', 'partners', 'Update partners'),
  perm('Delete Partner', 'delete_partner', 'partners', 'Delete/deactivate partners'),
  perm('Update Partner Organization', 'update_partner_organization', 'partners', 'Update partner organization section'),
  perm('Update Partner Contact', 'update_partner_contact', 'partners', 'Update partner contact section'),
  perm('Update Partner Profile', 'update_partner_profile', 'partners', 'Update partner profile section'),
  perm('View Partner Hierarchy', 'view_partner_hierarchy', 'partners', 'View partner hierarchy'),
  perm('View Partner Referral Stats', 'view_partner_referral_stats', 'partners', 'View partner referral analytics'),

  // Clinics
  perm('View Clinics', 'view_clinics', 'clinics', 'View clinics'),
  perm('Create Clinic', 'create_clinic', 'clinics', 'Create clinics'),
  perm('Update Clinic', 'update_clinic', 'clinics', 'Update clinics'),
  perm('Delete Clinic', 'delete_clinic', 'clinics', 'Delete/deactivate clinics'),
  perm('Update Clinic Status', 'update_clinic_status', 'clinics', 'Update clinic status'),
  perm('Update Clinic Provider', 'update_clinic_provider', 'clinics', 'Update clinic provider section'),
  perm('Update Clinic Location', 'update_clinic_location', 'clinics', 'Update clinic location section'),
  perm(
    'Update Clinic Practice Areas',
    'update_clinic_practice_areas',
    'clinics',
    'Update clinic practice areas section'
  ),

  // Dashboard
  perm('View Dashboard', 'view_dashboard', 'dashboard', 'View dashboard widgets and analytics'),
  perm('Export Dashboard', 'export_dashboard', 'dashboard', 'Export dashboard data'),

  // Walk-in
  perm('View Walk-in Queue', 'view_walkin_queue', 'walkin', 'View walk-in check-in queue'),
  perm(
    'Manage Walk-in Queue',
    'manage_walkin_queue',
    'walkin',
    'Call, complete, cancel, no-show, assign patient and create lead from walk-in entries'
  ),
  perm('Manage Walk-in Devices', 'manage_walkin_devices', 'walkin', 'Create, list and revoke walk-in iPad devices'),

  // Notifications
  perm('View Notifications', 'view_notifications', 'notifications', 'View notifications'),
  perm('Update Notifications', 'update_notifications', 'notifications', 'Mark notifications as read'),
  perm('Register Notification Token', 'register_notification_token', 'notifications', 'Register/update device token'),

  // Common
  perm('View Activity Types', 'view_activity_types', 'common', 'View activity type catalog'),
  perm('View System Info', 'view_system_info', 'common', 'View system info'),
  perm('Global Search', 'global_search', 'common', 'Run global search'),
  perm('Upload File', 'upload_file', 'common', 'Upload files'),
  perm('Delete File', 'delete_file', 'common', 'Delete files'),
  perm('Validate Email', 'validate_email', 'common', 'Validate email'),
  perm('Validate Phone', 'validate_phone', 'common', 'Validate phone'),
  perm('Mark All Notifications Read', 'mark_all_notifications_read', 'common', 'Mark all notifications as read'),

  // Communications
  perm('View Communications', 'view_communications', 'communications', 'View conversations and messages'),
  perm('Send Message', 'send_message', 'communications', 'Send SMS messages'),
  perm('Search Communications', 'search_communications', 'communications', 'Search conversations and messages'),
  perm('View Comm Contacts', 'view_comm_contacts', 'communications', 'View communication contacts'),
  perm('Create Comm Contact', 'create_comm_contact', 'communications', 'Create communication contacts'),
  perm('Update Comm Contact', 'update_comm_contact', 'communications', 'Update communication contacts'),
  perm(
    'Manage Comm Conversations',
    'manage_comm_conversations',
    'communications',
    'Update conversation status and tags'
  ),
  perm('Add Conversation Note', 'add_conv_note', 'communications', 'Add internal notes to conversations'),
  perm('Make Call', 'make_call', 'communications', 'Initiate outbound calls'),
  perm(
    'Manage A2P Registration',
    'manage_a2p_registration',
    'communications',
    'Manage A2P 10DLC registration and phone number'
  )
];
