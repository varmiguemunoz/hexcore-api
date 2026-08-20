const TREATMENT_TYPES = [
  { value: 'Physical Therapy', label: 'Physical Therapy' },
  { value: 'Chiropractic Care', label: 'Chiropractic Care' },
  { value: 'Medical Treatment', label: 'Medical Treatment' },
  { value: 'Surgery', label: 'Surgery' },
  { value: 'Pain Management', label: 'Pain Management' },
  { value: 'Rehabilitation', label: 'Rehabilitation' },
  { value: 'Psychological Counseling', label: 'Psychological Counseling' },
  { value: 'Other', label: 'Other' }
];

export class GetTreatmentTypesQuery {
  async execute() {
    return TREATMENT_TYPES;
  }
}
