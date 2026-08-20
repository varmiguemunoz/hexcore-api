const INCIDENT_TYPES = [
  { value: 'Car Accident', label: 'Car Accident' },
  { value: 'Truck Accident', label: 'Truck Accident' },
  { value: 'Motorcycle Accident', label: 'Motorcycle Accident' },
  { value: 'Slip and Fall', label: 'Slip and Fall' },
  { value: 'Trip and Fall', label: 'Trip and Fall' },
  { value: 'Medical Malpractice', label: 'Medical Malpractice' },
  { value: 'Workplace Injury', label: 'Workplace Injury' },
  { value: 'Dog Bite', label: 'Dog Bite' },
  { value: 'Product Defect', label: 'Product Defect' },
  { value: 'Other', label: 'Other' }
];

export class GetIncidentTypesQuery {
  async execute() {
    return INCIDENT_TYPES;
  }
}
