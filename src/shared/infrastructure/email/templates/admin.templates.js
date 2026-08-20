const year = () => new Date().getFullYear();

const adminHeader = (icon, label, color = '#1e40af') => `
  <div style="background: linear-gradient(135deg, ${color} 0%, ${color}cc 100%); border-radius:12px 12px 0 0; padding:28px 40px; text-align:center;">
    <h1 style="margin:0; color:#ffffff; font-size:26px; font-weight:700; letter-spacing:-0.5px;">Qliniq</h1>
    <p style="margin:8px 0 0; color:#ffffffcc; font-size:15px; font-weight:500;">${icon} ${label}</p>
  </div>`;

const adminFooter = () => `
  <div style="background:#f8fafc; border:1px solid #e2e8f0; border-top:none; border-radius:0 0 12px 12px; padding:20px 40px; text-align:center;">
    <p style="margin:0; font-size:13px; color:#cbd5e1;">© ${year()} Qliniq · Automated internal notification</p>
  </div>`;

const adminWrap = (headerHtml, bodyHtml) => `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0; padding:0; background-color:#f0f4f8; font-family: Arial, sans-serif;">
  <div style="max-width:600px; margin:32px auto; padding:0 16px;">
    ${headerHtml}
    <div style="background:#ffffff; border-left:1px solid #e2e8f0; border-right:1px solid #e2e8f0; padding:32px 40px;">
      ${bodyHtml}
    </div>
    ${adminFooter()}
  </div>
</body>
</html>`;

const row = (label, value) =>
  value
    ? `<tr><td style="padding:6px 0; font-size:14px; color:#64748b; width:40%;">${label}</td><td style="padding:6px 0; font-size:14px; color:#1e293b; font-weight:600;">${value}</td></tr>`
    : '';

const table = (rows) => `
  <table style="width:100%; border-collapse:collapse; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:16px; margin-top:16px;">
    ${rows}
  </table>`;

export const adminTemplates = {
  // ── Case ───────────────────────────────────────────────────────────────────

  'case.created': ({ caseNumber, patientName, caseId }) => ({
    subject: `New Case Created — ${caseNumber ?? caseId}`,
    html: adminWrap(
      adminHeader('📁', 'New Case Created'),
      `<p style="margin:0 0 8px; font-size:16px; color:#1e293b;">A new case has been opened in your organization.</p>
       ${table(`
         ${row('Case Number', caseNumber)}
         ${row('Patient', patientName)}
       `)}`
    )
  }),

  'case.archived': ({ caseNumber, caseId, reason }) => ({
    subject: `Case Archived — ${caseNumber ?? caseId}`,
    html: adminWrap(
      adminHeader('📦', 'Case Archived', '#92400e'),
      `<p style="margin:0 0 8px; font-size:16px; color:#1e293b;">A case has been archived.</p>
       ${table(`
         ${row('Case Number', caseNumber)}
         ${row('Reason', reason)}
       `)}`
    )
  }),

  'case.deleted': ({ caseNumber, caseId, deletedBy }) => ({
    subject: `Case Permanently Deleted — ${caseNumber ?? caseId}`,
    html: adminWrap(
      adminHeader('🗑️', 'Case Deleted', '#991b1b'),
      `<p style="margin:0 0 8px; font-size:16px; color:#1e293b;">A case has been permanently deleted and cannot be recovered.</p>
       ${table(`
         ${row('Case Number', caseNumber)}
       `)}`
    )
  }),

  // ── Clinic ─────────────────────────────────────────────────────────────────

  'clinic.created': ({ locationName, clinicId }) => ({
    subject: `New Clinic Added — ${locationName ?? clinicId}`,
    html: adminWrap(
      adminHeader('🏥', 'Clinic Created'),
      `<p style="margin:0 0 8px; font-size:16px; color:#1e293b;">A new clinic location has been added to your organization.</p>
       ${table(`
         ${row('Location', locationName)}
       `)}`
    )
  }),

  'clinic.updated': ({ locationName, clinicId }) => ({
    subject: `Clinic Updated — ${locationName ?? clinicId}`,
    html: adminWrap(
      adminHeader('✏️', 'Clinic Updated', '#0369a1'),
      `<p style="margin:0 0 8px; font-size:16px; color:#1e293b;">A clinic location has been updated.</p>
       ${table(`
         ${row('Location', locationName)}
       `)}`
    )
  }),

  'clinic.deleted': ({ locationName, clinicId }) => ({
    subject: `Clinic Deleted — ${locationName ?? clinicId}`,
    html: adminWrap(
      adminHeader('🗑️', 'Clinic Deleted', '#991b1b'),
      `<p style="margin:0 0 8px; font-size:16px; color:#1e293b;">A clinic location has been removed from your organization.</p>
       ${table(`
         ${row('Location', locationName)}
       `)}`
    )
  }),

  // ── Lead ───────────────────────────────────────────────────────────────────

  'lead.deleted': ({ firstName, lastName, id }) => {
    const name = [firstName, lastName].filter(Boolean).join(' ') || `#${id}`;
    return {
      subject: `Lead Deleted — ${name}`,
      html: adminWrap(
        adminHeader('🗑️', 'Lead Deleted', '#991b1b'),
        `<p style="margin:0 0 8px; font-size:16px; color:#1e293b;">A lead has been deleted from your organization.</p>
         ${table(`
           ${row('Lead', name)}
         `)}`
      )
    };
  },

  'lead.converted': ({ leadName, caseNumber, caseId, leadId }) => ({
    subject: `Lead Converted to Case — ${caseNumber ?? caseId}`,
    html: adminWrap(
      adminHeader('🔄', 'Lead Converted to Case', '#065f46'),
      `<p style="margin:0 0 8px; font-size:16px; color:#1e293b;">A lead has been successfully converted to a case.</p>
       ${table(`
         ${row('Lead', leadName)}
         ${row('New Case', caseNumber)}
       `)}`
    )
  }),

  // ── Organization ───────────────────────────────────────────────────────────

  'organization.updated': ({ companyName, organizationId }) => ({
    subject: `Organization Updated — ${companyName ?? organizationId}`,
    html: adminWrap(
      adminHeader('🏢', 'Organization Updated', '#0369a1'),
      `<p style="margin:0 0 8px; font-size:16px; color:#1e293b;">Your organization details have been updated.</p>
       ${table(`
         ${row('Organization', companyName)}
       `)}`
    )
  }),

  'organization.deleted': ({ companyName, organizationId }) => ({
    subject: `Organization Deactivated — ${companyName ?? organizationId}`,
    html: adminWrap(
      adminHeader('⚠️', 'Organization Deactivated', '#991b1b'),
      `<p style="margin:0 0 8px; font-size:16px; color:#1e293b;">Your organization has been deactivated.</p>
       ${table(`
         ${row('Organization', companyName)}
       `)}`
    )
  }),

  // ── Partner ────────────────────────────────────────────────────────────────

  'partner.created': ({ organizationName, partnerType, id }) => ({
    subject: `New Partner Added — ${organizationName ?? id}`,
    html: adminWrap(
      adminHeader('🤝', 'Partner Created'),
      `<p style="margin:0 0 8px; font-size:16px; color:#1e293b;">A new partner has been added to your organization.</p>
       ${table(`
         ${row('Partner', organizationName)}
         ${row('Type', partnerType)}
       `)}`
    )
  }),

  'partner.updated': ({ organizationName, id }) => ({
    subject: `Partner Updated — ${organizationName ?? id}`,
    html: adminWrap(
      adminHeader('✏️', 'Partner Updated', '#0369a1'),
      `<p style="margin:0 0 8px; font-size:16px; color:#1e293b;">A partner has been updated.</p>
       ${table(`
         ${row('Partner', organizationName)}
       `)}`
    )
  }),

  'partner.deleted': ({ organizationName, id }) => ({
    subject: `Partner Deleted — ${organizationName ?? id}`,
    html: adminWrap(
      adminHeader('🗑️', 'Partner Deleted', '#991b1b'),
      `<p style="margin:0 0 8px; font-size:16px; color:#1e293b;">A partner has been removed from your organization.</p>
       ${table(`
         ${row('Partner', organizationName)}
       `)}`
    )
  })
};
