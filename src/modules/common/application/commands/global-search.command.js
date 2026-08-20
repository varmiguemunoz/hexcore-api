import { BadRequestError, ForbiddenError } from '../../../../shared/errors/app.error.js';
import { ClinicLocationNotFoundError } from '../../../scheduling/domain/scheduling.errors.js';

const SUMMARY_TYPES = ['leads', 'cases', 'partners', 'clinics', 'locations'];
const FULL_RECORD_TYPES = ['lead', 'case', 'partner', 'clinic', 'location'];

const SUMMARY_TYPE_PERMISSION = {
  leads: 'view_leads',
  cases: 'view_cases',
  partners: 'view_partners',
  clinics: 'view_clinics',
  locations: 'view_clinics'
};

const FULL_TO_SUMMARY_TYPE = {
  lead: 'leads',
  case: 'cases',
  partner: 'partners',
  clinic: 'clinics',
  location: 'locations'
};

function normalizeTypes(types) {
  if (!Array.isArray(types) || types.length === 0) return SUMMARY_TYPES;
  return [...new Set(types)].filter((type) => SUMMARY_TYPES.includes(type));
}

function emptyCounts() {
  return {
    leads: 0,
    cases: 0,
    partners: 0,
    clinics: 0,
    locations: 0
  };
}

function distributeLimits(total, size) {
  if (size <= 0) return [];
  const base = Math.floor(total / size);
  let remainder = total % size;

  return Array.from({ length: size }, () => {
    const value = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
    return value;
  });
}

export class GlobalSearchCommand {
  constructor({
    searchRepo,
    commonRepo,
    getLeadHierarchyByIdQuery,
    getCaseHierarchyQuery,
    getPartnerHierarchyByIdQuery,
    getClinicByIdQuery
  }) {
    this._commonRepo = searchRepo;
    this._commonDataRepo = commonRepo;
    this._getLeadHierarchyById = getLeadHierarchyByIdQuery;
    this._getCaseHierarchy = getCaseHierarchyQuery;
    this._getPartnerHierarchyById = getPartnerHierarchyByIdQuery;
    this._getClinicById = getClinicByIdQuery;
  }

  #hasTypeAccess(permissions, summaryType) {
    const requiredPermission = SUMMARY_TYPE_PERMISSION[summaryType];
    return Array.isArray(permissions) && permissions.includes(requiredPermission);
  }

  async #searchByType({ type, organizationId, query, limit }) {
    if (!limit || limit <= 0) return [];

    if (type === 'leads') {
      return this._commonRepo.searchLeads({ organizationId, query, limit });
    }
    if (type === 'cases') {
      return this._commonRepo.searchCases({ organizationId, query, limit });
    }
    if (type === 'partners') {
      return this._commonRepo.searchPartners({ organizationId, query, limit });
    }
    if (type === 'clinics') {
      return this._commonRepo.searchClinics({ organizationId, query, limit });
    }
    if (type === 'locations') {
      return this._commonRepo.searchLocations({ organizationId, query, limit });
    }

    return [];
  }

  async #executeSummary({ organizationId, permissions, query, types, limit }) {
    const requestedTypes = normalizeTypes(types);
    const allowedTypes = requestedTypes.filter((type) => this.#hasTypeAccess(permissions, type));
    const counts = emptyCounts();

    if (allowedTypes.length === 0) {
      return { mode: 'summary', items: [], counts, total: 0 };
    }

    const distributedLimits = distributeLimits(limit, allowedTypes.length);
    const resultsByType = {};

    await Promise.all(
      allowedTypes.map(async (type, index) => {
        resultsByType[type] = await this.#searchByType({
          type,
          organizationId,
          query,
          limit: distributedLimits[index]
        });
      })
    );

    for (const type of allowedTypes) {
      counts[type] = Array.isArray(resultsByType[type]) ? resultsByType[type].length : 0;
    }

    const items = allowedTypes.flatMap((type) => resultsByType[type] || []);

    return {
      mode: 'summary',
      items,
      counts,
      total: items.length
    };
  }

  async #executeFull({ organizationId, permissions, recordType, recordId }) {
    if (!FULL_RECORD_TYPES.includes(recordType)) {
      throw new BadRequestError('Invalid record type');
    }

    const summaryType = FULL_TO_SUMMARY_TYPE[recordType];
    if (!this.#hasTypeAccess(permissions, summaryType)) {
      throw new ForbiddenError('You do not have permission to view this resource');
    }

    let record = null;

    if (recordType === 'lead') {
      record = await this._getLeadHierarchyById.execute({ leadId: recordId, organizationId });
    } else if (recordType === 'case') {
      record = await this._getCaseHierarchy.execute({ caseId: recordId, organizationId });
    } else if (recordType === 'partner') {
      record = await this._getPartnerHierarchyById.execute({ partnerId: recordId, organizationId });
    } else if (recordType === 'clinic') {
      record = await this._getClinicById.execute({ clinicId: recordId, organizationId });
    } else if (recordType === 'location') {
      const clinicLocation = await this._commonDataRepo.findClinicLocationById({
        clinicLocationId: recordId,
        organizationId
      });
      if (!clinicLocation) throw new ClinicLocationNotFoundError();
      record = {
        clinicLocation: typeof clinicLocation.get === 'function' ? clinicLocation.get({ plain: true }) : clinicLocation
      };
    }

    return {
      mode: 'full',
      recordType,
      recordId,
      record
    };
  }

  async execute({ organizationId, permissions, include, query, types, limit, recordType, recordId }) {
    if (include === 'full') {
      return this.#executeFull({ organizationId, permissions, recordType, recordId });
    }

    return this.#executeSummary({ organizationId, permissions, query, types, limit });
  }
}
