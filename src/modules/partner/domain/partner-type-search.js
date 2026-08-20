const PARTNER_TYPE_ALIASES = {
  law_firm: ['law_firm', 'law firm', 'lawfirm', 'law', 'firm'],
  medical_clinic: ['medical_clinic', 'medical clinic', 'medical', 'clinic'],
  other: ['other']
};

function normalizeSearchText(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');
}

export function getMatchingPartnerTypes(query) {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return [];

  return Object.entries(PARTNER_TYPE_ALIASES)
    .filter(([, aliases]) =>
      aliases.some((alias) => {
        const normalizedAlias = normalizeSearchText(alias);
        return normalizedAlias.includes(normalizedQuery);
      })
    )
    .map(([partnerType]) => partnerType);
}

export function partnerTypeMatchesQuery(partnerType, query) {
  return getMatchingPartnerTypes(query).includes(partnerType);
}
