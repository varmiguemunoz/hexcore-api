const ALL_ACTIONS = [
  {
    id: 'create_lead',
    title: 'Create Lead',
    description: 'Add a new lead to the system',
    icon: 'fa-user-plus',
    url: '/leads/create',
    permission: 'create_lead'
  },
  {
    id: 'create_case',
    title: 'Create Case',
    description: 'Open a new case',
    icon: 'fa-briefcase',
    url: '/cases/create',
    permission: 'create_case'
  },
  {
    id: 'add_contact',
    title: 'Add Contact',
    description: 'Add a new contact',
    icon: 'fa-address-book',
    url: '/contacts/create',
    permission: 'create_contact'
  },
  {
    id: 'add_company',
    title: 'Add Company',
    description: 'Add a partner company',
    icon: 'fa-building',
    url: '/companies/create',
    permission: 'create_company'
  },
  {
    id: 'invite_user',
    title: 'Invite User',
    description: 'Invite a team member',
    icon: 'fa-user-check',
    url: '/settings/users/invite',
    permission: 'manage_users'
  },
  {
    id: 'view_reports',
    title: 'View Reports',
    description: 'Access analytics and reports',
    icon: 'fa-chart-bar',
    url: '/reports',
    permission: 'view_reports'
  }
];

// Keyed by canonical roleKey (owner / manager / member / viewer)
const ROLE_PERMISSIONS = {
  viewer: ['view_reports'],
  member: ['create_lead', 'create_case', 'add_contact', 'view_reports'],
  manager: ['create_lead', 'create_case', 'add_contact', 'invite_user', 'view_reports'],
  owner: ALL_ACTIONS.map((a) => a.permission)
};

export class GetQuickActionsQuery {
  async execute({ roleKey }) {
    const allowed = ROLE_PERMISSIONS[roleKey];
    return allowed ? ALL_ACTIONS.filter((a) => allowed.includes(a.permission)) : ALL_ACTIONS;
  }
}
