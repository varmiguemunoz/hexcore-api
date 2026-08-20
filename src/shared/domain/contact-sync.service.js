import { unwrapPrismaClient } from '../infrastructure/database/prisma/prisma-transaction-context.js';

export function createContactSyncService({ prisma }) {
  function _db(opts) {
    return unwrapPrismaClient(opts?.transaction) ?? prisma;
  }

  return {
    async syncPersonal(
      { organizationId, createdFrom, sourceId, firstName, lastName, email, phone, address, city, state, zipCode },
      opts = {}
    ) {
      const normalizedEmail = email ? String(email).trim().toLowerCase() : null;
      const normalizedPhone = phone ? String(phone).trim() : null;

      if (!normalizedEmail && !normalizedPhone) return null;

      const db = _db(opts);

      const orClauses = [];
      if (normalizedEmail) orClauses.push({ email: normalizedEmail });
      if (normalizedPhone) orClauses.push({ phone: normalizedPhone });

      const existing = await db.contact.findFirst({
        where: { organizationId, type: 'personal', active: true, OR: orClauses }
      });
      if (existing) return existing;

      // email is required by the contacts schema — skip if unavailable
      if (!normalizedEmail) return null;

      return db.contact.create({
        data: {
          organizationId,
          type: 'personal',
          createdFrom: createdFrom ?? 'manual',
          sourceId: sourceId ?? null,
          firstName: firstName ?? null,
          lastName: lastName ?? null,
          email: normalizedEmail,
          phone: normalizedPhone,
          address: address ?? null,
          city: city ?? null,
          state: state ?? null,
          zipCode: zipCode ?? null
        }
      });
    },

    async syncBusiness(
      { organizationId, createdFrom, sourceId, companyName, companyType, contactPersonName, email, phone, website },
      opts = {}
    ) {
      const normalizedEmail = email ? String(email).trim().toLowerCase() : null;
      const normalizedPhone = phone ? String(phone).trim() : null;
      const normalizedCompanyName = companyName ? String(companyName).trim() : null;

      if (!normalizedEmail && !normalizedCompanyName) return null;

      const db = _db(opts);

      const orClauses = [];
      if (normalizedCompanyName) orClauses.push({ companyName: normalizedCompanyName });
      if (normalizedEmail) orClauses.push({ email: normalizedEmail });

      const existing = await db.contact.findFirst({
        where: { organizationId, type: 'business', active: true, OR: orClauses }
      });
      if (existing) return existing;

      // email is required by the contacts schema — skip if unavailable
      if (!normalizedEmail) return null;

      return db.contact.create({
        data: {
          organizationId,
          type: 'business',
          createdFrom: createdFrom ?? 'manual',
          sourceId: sourceId ?? null,
          companyName: normalizedCompanyName,
          companyType: companyType ?? null,
          contactPersonName: contactPersonName ?? null,
          email: normalizedEmail,
          phone: normalizedPhone,
          website: website ?? null
        }
      });
    }
  };
}
