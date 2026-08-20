export function isCaseNumberConflict(err) {
  if (err?.code !== 'P2002') return false;
  const target = err?.meta?.target;
  if (Array.isArray(target)) return target.includes('caseNumber');
  if (typeof target === 'string') return target === 'case_number' || target.endsWith('_case_number_key');
  return false;
}
