export async function mapCaseRow({
  row,
  coerced,
  organizationId,
  caseActivityRepo,
  caseWriteSupportRepo,
  transaction
}) {
  const { assignedToRaw, referralContactRaw, originalLeadId, incidentDate, caseNumber } = coerced;

  const errors = [];
  let resolvedAssignedTo = null;
  let resolvedReferralPartnerId = null;
  let resolvedReferralSourceId = null;

  // ── Resolve assignedTo → assignedToId ────────────────────────────────────
  if (assignedToRaw) {
    const assignedToAsInt = Number.parseInt(assignedToRaw, 10);
    let assignedUser = null;

    if (assignedToRaw.includes('@')) {
      assignedUser = await caseActivityRepo.findActiveUserByEmail(
        { email: assignedToRaw.toLowerCase() },
        { transaction }
      );
      if (!assignedUser) {
        errors.push({ field: 'assignedTo', code: 'INVALID_ASSIGNEE', message: 'assignedTo email does not exist' });
      }
    } else if (!Number.isInteger(assignedToAsInt) || assignedToAsInt < 1) {
      errors.push({
        field: 'assignedTo',
        code: 'INVALID_ASSIGNEE',
        message: 'assignedTo must be a valid user id or email'
      });
    } else {
      assignedUser = await caseActivityRepo.findActiveUserById({ id: assignedToAsInt }, { transaction });
      if (!assignedUser) {
        errors.push({ field: 'assignedTo', code: 'INVALID_ASSIGNEE', message: 'assignedTo user id does not exist' });
      }
    }

    if (assignedUser) {
      const orgUser = await caseActivityRepo.findOrganizationUserByID(
        { userId: assignedUser.id, organizationId },
        { transaction }
      );
      if (!orgUser) {
        errors.push({
          field: 'assignedTo',
          code: 'INVALID_ASSIGNEE',
          message: 'assignedTo is invalid for this organization'
        });
      } else {
        resolvedAssignedTo = assignedUser.id;
      }
    }
  }

  if (referralContactRaw) {
    if (!referralContactRaw.includes('@')) {
      errors.push({
        field: 'referralContactId',
        code: 'INVALID_REFERRAL_CONTACT',
        message: 'referralContactId must be a valid partner email'
      });
    } else {
      const partner = await caseActivityRepo.findActivePartnerByEmail(
        { organizationId, email: referralContactRaw.toLowerCase() },
        { transaction }
      );
      if (!partner) {
        errors.push({
          field: 'referralContactId',
          code: 'INVALID_REFERRAL_CONTACT',
          message: 'referralContactId partner email does not exist'
        });
      } else {
        resolvedReferralPartnerId = partner.id;
      }
    }
  }

  // ── Resolve referralSourceName → referralSourceId ─────────────────────────
  const referralSourceNameRaw = String(row.referralSourceName || '').trim();
  if (referralSourceNameRaw) {
    const referralSource = await caseActivityRepo.findReferralSourceByName(
      { organizationId, name: referralSourceNameRaw },
      { transaction }
    );
    if (referralSource) {
      resolvedReferralSourceId = referralSource.id;
    } else {
      errors.push({
        field: 'referralSourceName',
        code: 'INVALID_REFERRAL_SOURCE',
        message: `referralSourceName "${referralSourceNameRaw}" does not match any active referral source`
      });
    }
  }

  // ── Resolve originalLeadId ────────────────────────────────────────────────
  const resolvedLeadId = originalLeadId
    ? await caseWriteSupportRepo.resolveLeadId(organizationId, originalLeadId, { transaction })
    : null;

  if (!caseNumber && originalLeadId && !resolvedLeadId) {
    errors.push({
      field: 'originalLeadId',
      code: 'INVALID_LEAD_REFERENCE',
      message: 'originalLeadId does not exist in this organization'
    });
  }

  if (errors.length > 0) {
    return { errors, payload: null };
  }

  return {
    errors: [],
    payload: {
      resolvedAssignedTo,
      resolvedReferralPartnerId,
      resolvedReferralSourceId,
      resolvedLeadId,
      incidentDate,
      caseNumber
    }
  };
}
