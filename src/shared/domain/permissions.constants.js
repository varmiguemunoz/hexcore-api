export const PERMISSIONS = {
  // Cases
  VIEW_CASES: 'view_cases',
  CREATE_CASE: 'create_case',
  UPDATE_CASE: 'update_case',
  UPDATE_CASE_PATIENT: 'update_case_patient',
  UPDATE_CASE_DETAILS: 'update_case_details',
  UPDATE_CASE_TREATMENT: 'update_case_treatment',
  UPDATE_CASE_STATUS: 'update_case_status',
  UPDATE_CASE_FINANCIAL: 'update_case_financial',
  ADD_CASE_NOTE: 'add_case_note',
  ARCHIVE_CASE: 'archive_case',
  RESTORE_CASE: 'restore_case',
  DELETE_CASE: 'delete_case',
  VIEW_CASE_TYPES: 'view_case_types',
  VIEW_CASE_HIERARCHY: 'view_case_hierarchy',
  APPROVE_LIEN_REDUCTIONS: 'approve_lien_reductions',
  VIEW_LIEN_FORECAST: 'view_lien_forecast',
  VIEW_SOAP_NOTES: 'view_soap_notes',
  MANAGE_SOAP_NOTES: 'manage_soap_notes',
  VIEW_REFERRALS: 'view_referrals',
  MANAGE_REFERRALS: 'manage_referrals',

  // Leads
  VIEW_LEADS: 'view_leads',
  CREATE_LEAD: 'create_lead',
  UPDATE_LEAD: 'update_lead',
  UPDATE_LEAD_INTAKE: 'update_lead_intake',
  UPDATE_LEAD_PATIENT: 'update_lead_patient',
  UPDATE_LEAD_STATUS: 'update_lead_status',
  DELETE_LEAD: 'delete_lead',
  CONVERT_LEAD: 'convert_lead',
  VIEW_LEAD_SOURCES: 'view_lead_sources',
  VIEW_LEAD_HIERARCHY: 'view_lead_hierarchy',
  SEARCH_LEAD_CONTACTS: 'search_lead_contacts',

  // Contacts
  VIEW_CONTACTS: 'view_contacts',
  CREATE_CONTACT: 'create_contact',
  UPDATE_CONTACT: 'update_contact',
  DELETE_CONTACT: 'delete_contact',
  VIEW_CONTACT_CATALOGS: 'view_contact_catalogs',
  ADD_CONTACT_INTERACTION: 'add_contact_interaction',

  // Companies
  VIEW_COMPANIES: 'view_companies',
  CREATE_COMPANY: 'create_company',
  UPDATE_COMPANY: 'update_company',
  UPDATE_COMPANY_STATUS: 'update_company_status',
  DELETE_COMPANY: 'delete_company',
  VIEW_COMPANY_CATALOGS: 'view_company_catalogs',
  VIEW_COMPANY_REFERRALS: 'view_company_referrals',
  VIEW_COMPANY_STATS: 'view_company_stats',
  ADD_COMPANY_INTERACTION: 'add_company_interaction',

  // Partners
  VIEW_PARTNERS: 'view_partners',
  CREATE_PARTNER: 'create_partner',
  UPDATE_PARTNER: 'update_partner',
  UPDATE_PARTNER_CONTACT: 'update_partner_contact',
  UPDATE_PARTNER_ORGANIZATION: 'update_partner_organization',
  UPDATE_PARTNER_PROFILE: 'update_partner_profile',
  DELETE_PARTNER: 'delete_partner',
  VIEW_PARTNER_HIERARCHY: 'view_partner_hierarchy',
  VIEW_PARTNER_REFERRAL_STATS: 'view_partner_referral_stats',

  // Clinics
  VIEW_CLINICS: 'view_clinics',
  CREATE_CLINIC: 'create_clinic',
  UPDATE_CLINIC: 'update_clinic',
  UPDATE_CLINIC_LOCATION: 'update_clinic_location',
  UPDATE_CLINIC_PRACTICE_AREAS: 'update_clinic_practice_areas',
  UPDATE_CLINIC_PROVIDER: 'update_clinic_provider',
  UPDATE_CLINIC_STATUS: 'update_clinic_status',
  DELETE_CLINIC: 'delete_clinic',

  // Users
  VIEW_USERS: 'view_users',
  CREATE_USER: 'create_user',
  UPDATE_USER: 'update_user',
  UPDATE_USER_STATUS: 'update_user_status',
  DELETE_USER: 'delete_user',
  RESEND_USER_INVITATION: 'resend_user_invitation',
  VIEW_USER_DEPARTMENTS: 'view_user_departments',
  VIEW_USER_ROLES: 'view_user_roles',

  // Roles & Permissions
  VIEW_ROLE: 'view_role',
  VIEW_ROLES: 'view_roles',
  CREATE_ROLE: 'create_role',
  UPDATE_ROLE: 'update_role',
  DELETE_ROLE: 'delete_role',
  VIEW_PERMISSIONS: 'view_permissions',
  ASSIGN_PERMISSION: 'assign_permission',
  REVOKE_PERMISSION: 'revoke_permission',

  // Organization
  CREATE_ORGANIZATION: 'create_organization',
  UPDATE_ORGANIZATION: 'update_organization',
  UPDATE_ORGANIZATION_SETTINGS: 'update_organization_settings',
  UPDATE_ORGANIZATION_USER_ROLE: 'update_organization_user_role',
  DELETE_ORGANIZATION: 'delete_organization',
  VIEW_ORGANIZATION_SETTINGS: 'view_organization_settings',

  // Dashboard
  VIEW_DASHBOARD: 'view_dashboard',
  EXPORT_DASHBOARD: 'export_dashboard',

  // Files
  VIEW_FILES: 'view_files',
  UPLOAD_FILE: 'upload_file',
  DELETE_FILE: 'delete_file',
  UPDATE_NOTIFICATIONS: 'update_notifications',

  // Notifications
  VIEW_NOTIFICATIONS: 'view_notifications',
  MARK_ALL_NOTIFICATIONS_READ: 'mark_all_notifications_read',
  REGISTER_NOTIFICATION_TOKEN: 'register_notification_token',

  // Walk-in
  VIEW_WALKIN_QUEUE: 'view_walkin_queue',
  MANAGE_WALKIN_QUEUE: 'manage_walkin_queue',
  MANAGE_WALKIN_DEVICES: 'manage_walkin_devices',

  // Communications
  VIEW_COMMUNICATIONS: 'view_communications',
  SEND_MESSAGE: 'send_message',
  SEARCH_COMMUNICATIONS: 'search_communications',
  VIEW_COMM_CONTACTS: 'view_comm_contacts',
  CREATE_COMM_CONTACT: 'create_comm_contact',
  UPDATE_COMM_CONTACT: 'update_comm_contact',
  MANAGE_COMM_CONVERSATIONS: 'manage_comm_conversations',
  ADD_CONV_NOTE: 'add_conv_note',
  MAKE_CALL: 'make_call',
  MANAGE_A2P_REGISTRATION: 'manage_a2p_registration',

  // Orders
  VIEW_ORDERS: 'view_orders',
  CREATE_ORDER: 'create_order',
  UPDATE_ORDER: 'update_order',
  UPDATE_ORDER_STATUS: 'update_order_status',
  DELETE_ORDER: 'delete_order',

  // Common
  GLOBAL_SEARCH: 'global_search',
  VALIDATE_EMAIL: 'validate_email',
  VALIDATE_PHONE: 'validate_phone',
  VIEW_ACTIVITY_TYPES: 'view_activity_types',
  CREATE_QUICK_REFERRAL_SOURCE: 'create_quick_referral_source',
  VIEW_SYSTEM_INFO: 'view_system_info'
};
