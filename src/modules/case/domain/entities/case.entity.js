import { sanitizeText } from '../../../../shared/utils/sanitize.js';
import { toIntOrNull, toNumberOrNull } from '../../../../shared/utils/utils.js';

const DIGITAL_MARKETING_LEAD_SOURCE = 'Digital Marketing';
const MEDICAL_PROVIDER_LEAD_SOURCE = 'Medical Provider';
const DIGITAL_MARKETING_CHANNEL_SLUGS = new Set([
  'google_organic',
  'google_ppc',
  'social_facebook',
  'social_tiktok',
  'social_other'
]);

export class Case {
  static normalizeNumericFields(data, fields) {
    const normalized = { ...data };
    fields.forEach((f) => {
      if (normalized[f] !== undefined && normalized[f] !== null && normalized[f] !== '') {
        normalized[f] = toIntOrNull(normalized[f]) ?? normalized[f];
      }
    });
    return normalized;
  }

  static normalizeDecimalFields(data, fields) {
    const normalized = { ...data };
    fields.forEach((f) => {
      if (normalized[f] !== undefined && normalized[f] !== null && normalized[f] !== '') {
        normalized[f] = toNumberOrNull(normalized[f]) ?? normalized[f];
      }
    });
    return normalized;
  }

  static normalizeArrayFields(data, fields) {
    const normalized = { ...data };
    fields.forEach((f) => {
      if (Array.isArray(normalized[f])) {
        normalized[f] = normalized[f].join(', ');
      }
    });
    return normalized;
  }

  static normalizeFieldAliases(fields) {
    const out = { ...fields };

    const lienTypeMapping = {
      standard: 'lien',
      lop: 'lop',
      other: 'other'
    };

    const lienStatusMapping = {
      pending: 'pending',
      active: 'negotiating',
      satisfied: 'satisfied',
      released: 'satisfied',
      disputed: 'negotiating'
    };

    if (out.description !== undefined) {
      out.caseDescription = out.description;
      delete out.description;
    }
    if (out.assignedTo !== undefined) {
      out.assignedToId = out.assignedTo;
      delete out.assignedTo;
    }
    if (out.totalBilled !== undefined) {
      out.totalAmountBilled = out.totalBilled;
      delete out.totalBilled;
    }

    if (out.lienType !== undefined) {
      out.lienLopType = lienTypeMapping[out.lienType] || out.lienType;
      delete out.lienType;
    }

    if (out.lienStatus !== undefined) {
      out.lienStatus = lienStatusMapping[out.lienStatus] || out.lienStatus;
    }

    if (out.referralSource !== undefined) {
      const channel = out.referralSource === '' ? null : out.referralSource;
      const isDigitalMarketingChannel =
        out.leadSource === DIGITAL_MARKETING_LEAD_SOURCE ||
        (channel != null && DIGITAL_MARKETING_CHANNEL_SLUGS.has(String(channel)));

      const storeInAttribution = isDigitalMarketingChannel || out.leadSource === MEDICAL_PROVIDER_LEAD_SOURCE;

      if (storeInAttribution) {
        if (out.referralAttribution === undefined) out.referralAttribution = channel;
        delete out.referralSource;
      }
    }

    return out;
  }

  static sanitizeTextFields(data, fields) {
    const sanitized = { ...data };
    fields.forEach((f) => {
      if (sanitized[f] !== undefined) {
        sanitized[f] = sanitizeText(sanitized[f]);
      }
    });
    return sanitized;
  }

  static mapFields(source, fieldList) {
    const mapped = {};
    fieldList.forEach((f) => {
      if (source[f] !== undefined && source[f] !== null && source[f] !== '') {
        mapped[f] = source[f];
      }
    });
    return mapped;
  }

  static mapFieldsForUpdate(source, fieldList) {
    const mapped = {};
    fieldList.forEach((f) => {
      if (source[f] !== undefined) {
        mapped[f] = source[f];
      }
    });
    return mapped;
  }
}
