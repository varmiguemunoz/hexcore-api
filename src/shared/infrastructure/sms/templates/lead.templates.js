export const leadSmsTemplates = {
  'lead.created': ({ patientName }) => ({
    body: `Hi ${patientName}, we've received your inquiry and will be in touch shortly. Reply STOP to opt out.`
  }),

  'lead.converted': ({ patientName }) => ({
    body: `Hi ${patientName}, your case has been opened and a coordinator will contact you soon. Reply STOP to opt out.`
  })
};
