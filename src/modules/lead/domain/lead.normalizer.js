export const normalizeLeadAliases = (fields) => {
  const out = { ...fields };
  if (out.assignedTo !== undefined) {
    out.assignedIntakeCoordinatorId = out.assignedTo;
    delete out.assignedTo;
  }
  if (out.incidentType !== undefined) {
    out.caseType = out.incidentType;
    delete out.incidentType;
  }
  if (out.incidentDate !== undefined) {
    out.dateOfIncident = out.incidentDate;
    delete out.incidentDate;
  }
  if (out.legalStatus !== undefined) {
    out.legalRepresentationStatus = out.legalStatus;
    delete out.legalStatus;
  }
  if (out.referralContactId !== undefined) {
    out.referralPartnerId = out.referralContactId;
    delete out.referralContactId;
  }
  return out;
};
