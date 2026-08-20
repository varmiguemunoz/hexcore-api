const DEPARTMENTS = [
  { value: 'Administration', label: 'Administration' },
  { value: 'Case Management', label: 'Case Management' },
  { value: 'Lead Generation', label: 'Lead Generation' },
  { value: 'Client Relations', label: 'Client Relations' },
  { value: 'Legal', label: 'Legal' },
  { value: 'Medical', label: 'Medical' },
  { value: 'Finance', label: 'Finance' },
  { value: 'IT', label: 'IT' },
  { value: 'Other', label: 'Other' }
];

export class GetUserDepartmentsQuery {
  async execute() {
    return DEPARTMENTS;
  }
}
