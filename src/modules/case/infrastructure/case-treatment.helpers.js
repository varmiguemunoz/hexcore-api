export const clinicDisplayName = (clinic) => clinic?.providerName || clinic?.locationName || null;

const treatmentProviderRelationBase = (treatment) => {
  if (!Object.prototype.hasOwnProperty.call(treatment, 'treatmentProviderId')) {
    return {};
  }

  const clinicId = treatment.treatmentProviderId ?? null;
  if (clinicId) {
    return { treatmentProvider: { connect: { id: clinicId } } };
  }

  return null;
};

/** For create: connect when set; omit relation when explicitly null (disconnect is invalid on create). */
export const treatmentProviderRelationForCreate = (treatment) => {
  const relation = treatmentProviderRelationBase(treatment);
  return relation ?? {};
};

/** For update: connect when set; disconnect when explicitly null. */
export const treatmentProviderRelation = (treatment) => {
  const relation = treatmentProviderRelationBase(treatment);
  if (relation === null) {
    return { treatmentProvider: { disconnect: true } };
  }
  return relation;
};
