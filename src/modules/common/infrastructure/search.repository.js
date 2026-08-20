import { getMatchingPartnerTypes, partnerTypeMatchesQuery } from '../../partner/domain/partner-type-search.js';

function includesQuery(value, queryLower) {
  return String(value || '')
    .toLowerCase()
    .includes(queryLower);
}

function cleanText(value, fallback = '') {
  const normalized = String(value || '').trim();
  return normalized || fallback;
}

const ilike = (query) => ({ contains: query, mode: 'insensitive' });

export class SearchRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async searchLeads({ organizationId, query, limit }) {
    const queryLower = query.toLowerCase();
    const leads = await this._prisma.lead.findMany({
      where: {
        organizationId,
        patient: {
          OR: [
            { firstName: ilike(query) },
            { lastName: ilike(query) },
            { email: ilike(query) },
            { phone: ilike(query) }
          ]
        }
      },
      include: {
        patient: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        status: { select: { code: true, name: true } }
      },
      orderBy: { updatedAt: 'desc' },
      take: limit
    });

    return leads.map((lead) => {
      const patient = lead.patient || {};
      const matchedFields = [];
      if (includesQuery(patient.firstName, queryLower) || includesQuery(patient.lastName, queryLower)) {
        matchedFields.push('patientName');
      }
      if (includesQuery(patient.email, queryLower)) matchedFields.push('email');
      if (includesQuery(patient.phone, queryLower)) matchedFields.push('phone');

      const patientName = cleanText(`${patient.firstName || ''} ${patient.lastName || ''}`, `Lead #${lead.id}`);
      const statusCode = lead.status?.code ?? 'unknown';

      return {
        id: lead.id,
        type: 'lead',
        title: patientName,
        subtitle: statusCode,
        url: `/leads/${lead.id}`,
        matchedFields,
        preview: {
          email: patient.email || null,
          phone: patient.phone || null,
          statusCode
        }
      };
    });
  }

  async searchCases({ organizationId, query, limit }) {
    const queryLower = query.toLowerCase();
    const cases = await this._prisma.case.findMany({
      where: {
        organizationId,
        OR: [
          { caseNumber: ilike(query) },
          { caseDescription: ilike(query) },
          { patient: { firstName: ilike(query) } },
          { patient: { lastName: ilike(query) } },
          { patient: { email: ilike(query) } },
          { patient: { phone: ilike(query) } }
        ]
      },
      include: {
        patient: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        status: { select: { code: true, name: true } } // status is FK to CaseStatus
      },
      orderBy: { updatedAt: 'desc' },
      take: limit
    });

    return cases.map((caseItem) => {
      const patient = caseItem.patient || {};
      const matchedFields = [];

      if (includesQuery(caseItem.caseNumber, queryLower)) matchedFields.push('caseNumber');
      if (includesQuery(caseItem.caseDescription, queryLower)) matchedFields.push('caseDescription');
      if (includesQuery(patient.firstName, queryLower) || includesQuery(patient.lastName, queryLower)) {
        matchedFields.push('patientName');
      }
      if (includesQuery(patient.email, queryLower)) matchedFields.push('email');
      if (includesQuery(patient.phone, queryLower)) matchedFields.push('phone');

      const patientName = cleanText(`${patient.firstName || ''} ${patient.lastName || ''}`, 'No patient');
      const statusCode = caseItem.status?.code ?? 'unknown';

      return {
        id: caseItem.id,
        type: 'case',
        title: `${caseItem.caseNumber} - ${cleanText(caseItem.caseDescription, `Case #${caseItem.id}`)}`,
        subtitle: `${patientName} • ${statusCode}`,
        url: `/cases/${caseItem.id}`,
        matchedFields,
        preview: {
          caseNumber: caseItem.caseNumber,
          patientEmail: patient.email || null,
          patientPhone: patient.phone || null
        }
      };
    });
  }

  async searchPartners({ organizationId, query, limit }) {
    const queryLower = query.toLowerCase();
    const partnerTypeMatches = getMatchingPartnerTypes(query);
    const partnerSearchFilters = [
      { organizationName: ilike(query) },
      { mainPhone: ilike(query) },
      { generalEmail: ilike(query) },
      { websiteUrl: ilike(query) }
    ];

    if (partnerTypeMatches.length > 0) {
      partnerSearchFilters.push({ partnerType: { in: partnerTypeMatches } });
    }

    const partners = await this._prisma.partner.findMany({
      where: {
        organizationId,
        OR: partnerSearchFilters
      },
      select: {
        id: true,
        organizationName: true,
        partnerType: true,
        relationshipStatus: true,
        mainPhone: true,
        generalEmail: true,
        websiteUrl: true
      },
      orderBy: { updatedAt: 'desc' },
      take: limit
    });

    return partners.map((partner) => {
      const matchedFields = [];
      if (includesQuery(partner.organizationName, queryLower)) matchedFields.push('organizationName');
      if (partnerTypeMatchesQuery(partner.partnerType, query)) matchedFields.push('partnerType');
      if (includesQuery(partner.mainPhone, queryLower)) matchedFields.push('phone');
      if (includesQuery(partner.generalEmail, queryLower)) matchedFields.push('email');
      if (includesQuery(partner.websiteUrl, queryLower)) matchedFields.push('website');

      const partnerType = cleanText(partner.partnerType, 'Partner');
      const relationshipStatus = cleanText(partner.relationshipStatus, 'Unknown status');

      return {
        id: partner.id,
        type: 'partner',
        title: cleanText(partner.organizationName, `Partner #${partner.id}`),
        subtitle: `${partnerType} • ${relationshipStatus}`,
        url: `/partners/${partner.id}`,
        matchedFields,
        preview: {
          phone: partner.mainPhone || null,
          email: partner.generalEmail || null,
          website: partner.websiteUrl || null
        }
      };
    });
  }

  async searchClinics({ organizationId, query, limit }) {
    const queryLower = query.toLowerCase();
    const clinics = await this._prisma.clinic.findMany({
      where: {
        organizationId,
        OR: [
          { locationName: ilike(query) },
          { providerName: ilike(query) },
          { phone: ilike(query) },
          { email: ilike(query) },
          { address1: ilike(query) },
          { address2: ilike(query) },
          { city: ilike(query) },
          { state: ilike(query) },
          { zip: ilike(query) }
        ]
      },
      select: {
        id: true,
        locationName: true,
        providerName: true,
        address1: true,
        address2: true,
        city: true,
        state: true,
        zip: true,
        phone: true,
        email: true
      },
      orderBy: { updatedAt: 'desc' },
      take: limit
    });

    return clinics.map((clinic) => {
      const matchedFields = [];
      if (includesQuery(clinic.locationName, queryLower)) matchedFields.push('locationName');
      if (includesQuery(clinic.providerName, queryLower)) matchedFields.push('providerName');
      if (includesQuery(clinic.phone, queryLower)) matchedFields.push('phone');
      if (includesQuery(clinic.email, queryLower)) matchedFields.push('email');
      if (
        includesQuery(clinic.address1, queryLower) ||
        includesQuery(clinic.address2, queryLower) ||
        includesQuery(clinic.city, queryLower) ||
        includesQuery(clinic.state, queryLower) ||
        includesQuery(clinic.zip, queryLower)
      ) {
        matchedFields.push('address');
      }

      const providerName = cleanText(clinic.providerName, 'No provider');
      const city = cleanText(clinic.city, '');
      const state = cleanText(clinic.state, '');
      const location = [city, state].filter(Boolean).join(', ');
      const subtitle = location ? `${providerName} • ${location}` : providerName;
      const address = [clinic.address1, clinic.address2, clinic.city, clinic.state, clinic.zip]
        .filter(Boolean)
        .join(', ');

      return {
        id: clinic.id,
        type: 'clinic',
        title: cleanText(clinic.locationName, `Clinic #${clinic.id}`),
        subtitle,
        url: `/clinics/${clinic.id}`,
        matchedFields,
        preview: { address: address || null, phone: clinic.phone || null, email: clinic.email || null }
      };
    });
  }

  async searchLocations({ organizationId, query, limit }) {
    const queryLower = query.toLowerCase();
    const locations = await this._prisma.schClinicLocation.findMany({
      where: {
        organizationId,
        OR: [{ name: ilike(query) }, { address: ilike(query) }, { phone: ilike(query) }, { email: ilike(query) }]
      },
      select: { id: true, name: true, address: true, phone: true, email: true, businessHours: true },
      orderBy: { updatedAt: 'desc' },
      take: limit
    });

    return locations.map((location) => {
      const matchedFields = [];
      if (includesQuery(location.name, queryLower)) matchedFields.push('name');
      if (includesQuery(location.address, queryLower)) matchedFields.push('address');
      if (includesQuery(location.phone, queryLower)) matchedFields.push('phone');
      if (includesQuery(location.email, queryLower)) matchedFields.push('email');

      return {
        id: location.id,
        type: 'location',
        title: cleanText(location.name, `Location #${location.id}`),
        subtitle: cleanText(location.address, 'No address'),
        url: `/scheduling/clinic-locations/${location.id}`,
        matchedFields,
        preview: {
          address: location.address || null,
          phone: location.phone || null,
          email: location.email || null
        }
      };
    });
  }

  async isEmailAvailable({ email, excludeUserId }) {
    const where = { email, status: 'active' };
    if (excludeUserId) where.id = { not: excludeUserId };

    const existing = await this._prisma.user.findFirst({ where });
    return !existing;
  }

  async isPhoneAvailable({ organizationId, phone, excludeContactId }) {
    const where = { organizationId, phone, active: true };
    if (excludeContactId) where.id = { not: excludeContactId };

    const existing = await this._prisma.contact.findFirst({ where });
    return !existing;
  }
}
