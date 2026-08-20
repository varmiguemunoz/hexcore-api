export function isFeatureEnabled(organization, key) {
  if (!organization || !organization.featureToggles) return false;
  return organization.featureToggles[key] === true;
}
