function parseCityStateZip(segment) {
  if (!segment) return { city: null, state: null, zipCode: null };

  const match = segment.match(/^(.+?),\s*([A-Za-z]{2})\s+(\d{5}(?:-\d{4})?)$/);
  if (match) {
    return { city: match[1].trim(), state: match[2].toUpperCase(), zipCode: match[3] };
  }

  const parts = segment
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 3) {
    const zipCode = parts[parts.length - 1];
    const state = parts[parts.length - 2];
    const city = parts[parts.length - 3];
    return { city, state, zipCode };
  }

  return { city: null, state: null, zipCode: null };
}

/** Parse wizard primaryAddress textarea into partners address columns. */
export function parsePartnerPrimaryAddress(primaryAddress) {
  if (!primaryAddress || typeof primaryAddress !== 'string') {
    return { addressLine1: null, addressLine2: null, city: null, state: null, zipCode: null };
  }

  const text = primaryAddress.trim();
  if (!text) {
    return { addressLine1: null, addressLine2: null, city: null, state: null, zipCode: null };
  }

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 1) {
    const commaParts = lines[0]
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    if (commaParts.length >= 3) {
      const tail = commaParts.slice(-2).join(', ');
      const { city, state, zipCode } = parseCityStateZip(`${commaParts[commaParts.length - 3]}, ${tail}`);
      return {
        addressLine1: commaParts.slice(0, -3).join(', ') || commaParts[0],
        addressLine2: null,
        city,
        state,
        zipCode
      };
    }
    return { addressLine1: lines[0], addressLine2: null, city: null, state: null, zipCode: null };
  }

  const addressLine1 = lines[0];
  const addressLine2 = lines.length > 2 ? lines[1] : null;
  const { city, state, zipCode } = parseCityStateZip(lines[lines.length - 1]);

  return { addressLine1, addressLine2, city, state, zipCode };
}

export function formatPartnerPrimaryAddress(partner) {
  if (!partner) return null;
  const parts = [
    partner.addressLine1,
    partner.addressLine2,
    [partner.city, partner.state, partner.zipCode].filter(Boolean).join(', ')
  ].filter(Boolean);
  return parts.length ? parts.join('\n') : null;
}
