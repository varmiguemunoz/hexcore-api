export const PATIENT_FIELDS = [
  'firstName',
  'middleName',
  'lastName',
  'email',
  'gender',
  'state',
  'city',
  'zipCode',
  'address',
  'phone',
  'dateOfBirth',
  'preferredLanguage',
  'preferredContact',
  'maritalStatus',
  'last4DigitsOfSSN',
  'emergencyContactName',
  'emergencyContactPhone',
  'emergencyContactRelation'
];

export const LEAD_FIELDS = [
  'incidentDescription',
  'caseType',
  'dateOfIncident',
  'legalRepresentationStatus',
  'assignedIntakeCoordinatorId',
  'referralPartnerId',
  'sourceId',
  'marketingChannelId',
  'attorneyPartnerId',
  'priority',
  'estimatedValue',
  'notes',
  'createdBy'
];

export const LEAD_UPDATE_FIELDS = [
  'incidentDescription',
  'caseType',
  'dateOfIncident',
  'legalRepresentationStatus',
  'assignedIntakeCoordinatorId',
  'referralPartnerId',
  'sourceId',
  'marketingChannelId',
  'attorneyPartnerId',
  'priority',
  'estimatedValue',
  'notes'
];

export const CONTACT_FIELDS = ['firstName', 'lastName', 'email', 'phone', 'address', 'city', 'state', 'zipCode'];

export const SOURCES = [
  { value: 'Website', label: 'Website' },
  { value: 'Phone Call', label: 'Phone Call' },
  { value: 'Referral', label: 'Referral' },
  { value: 'Walk-in', label: 'Walk-in' },
  { value: 'Email', label: 'Email' },
  { value: 'Social Media', label: 'Social Media' },
  { value: 'Advertisement', label: 'Advertisement' },
  { value: 'Other', label: 'Other' },
  { value: 'Friends and Family', label: 'Friends and Family' }
];
