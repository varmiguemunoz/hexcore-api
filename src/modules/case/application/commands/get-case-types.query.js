const CASE_TYPES = [
  { value: 'Personal Injury', label: 'Personal Injury' },
  { value: 'Motor Vehicle Accident', label: 'Motor Vehicle Accident' },
  { value: 'Slip and Fall', label: 'Slip and Fall' },
  { value: 'Medical Malpractice', label: 'Medical Malpractice' },
  { value: 'Workers Compensation', label: 'Workers Compensation' },
  { value: 'Product Liability', label: 'Product Liability' },
  { value: 'Other', label: 'Other' }
];

export class GetCaseTypesQuery {
  async execute() {
    return CASE_TYPES;
  }
}
