export const appointmentSmsTemplates = {
  'appointment.created': ({ patientName, date, time, providerName }) => ({
    body: `Hi ${patientName}, your appointment with ${providerName} is confirmed for ${date} at ${time}. Reply STOP to opt out.`
  }),

  'appointment.rescheduled': ({ patientName, date, time, providerName }) => ({
    body: `Hi ${patientName}, your appointment with ${providerName} has been rescheduled to ${date} at ${time}. Reply STOP to opt out.`
  }),

  'appointment.cancelled': ({ patientName, providerName }) => ({
    body: `Hi ${patientName}, your appointment with ${providerName} has been cancelled. Please contact us to reschedule. Reply STOP to opt out.`
  })
};
