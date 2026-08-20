export const caseTemplates = {
  'case.created': ({ caseNumber, title, patientName }) => ({
    subject: `New Case Created — ${caseNumber}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a1a2e;">New Case Created</h2>
        <p>A new case has been created in hexcore.</p>
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding: 8px; font-weight: bold;">Case Number</td><td>${caseNumber}</td></tr>
          <tr><td style="padding: 8px; font-weight: bold;">Title</td><td>${title}</td></tr>
          <tr><td style="padding: 8px; font-weight: bold;">Patient</td><td>${patientName ?? 'N/A'}</td></tr>
        </table>
      </div>
    `
  }),

  'case.statusChanged': ({ caseNumber, status, previousStatus }) => ({
    subject: `Case ${caseNumber} — Status Update`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a1a2e;">Case Status Updated</h2>
        <p>Case <strong>${caseNumber}</strong> status has changed.</p>
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding: 8px; font-weight: bold;">Previous Status</td><td>${previousStatus}</td></tr>
          <tr><td style="padding: 8px; font-weight: bold;">New Status</td><td style="color: #2e7d32;">${status}</td></tr>
        </table>
      </div>
    `
  })
};
