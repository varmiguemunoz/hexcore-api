const CONTACT_TYPES = [
  { value: 'personal', label: 'Personal', icon: 'fa-user' },
  { value: 'business', label: 'Business', icon: 'fa-building' }
];

export class GetContactTypesQuery {
  async execute() {
    return CONTACT_TYPES;
  }
}
