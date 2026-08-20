const COMPANY_TYPES = [
  { value: 'Law Firm', label: 'Law Firm' },
  { value: 'Medical Clinic', label: 'Medical Clinic' },
  { value: 'Doctor', label: 'Doctor' },
  { value: 'Attorney', label: 'Attorney' },
  { value: 'Insurance', label: 'Insurance' },
  { value: 'Other', label: 'Other' }
];

export class GetCompanyTypesQuery {
  async execute() {
    return COMPANY_TYPES;
  }
}
