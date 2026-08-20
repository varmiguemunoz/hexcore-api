const NON_DESTRUCTIVE_REQUIRED_FIELDS = new Set(['caseType', 'dateOfIncident']);

export function leadPatchPolicy(payload = {}) {
  const sanitized = { ...payload };

  for (const field of NON_DESTRUCTIVE_REQUIRED_FIELDS) {
    if (sanitized[field] === null || sanitized[field] === '') {
      delete sanitized[field];
    }
  }

  return sanitized;
}
