export const SchedulingEvents = {
  appointmentCreated: (appointmentId, organizationId, meta = {}) => ({
    name: 'appointment.created',
    payload: { appointmentId, organizationId, ...meta }
  }),
  appointmentUpdated: (appointmentId, organizationId) => ({
    name: 'appointment.updated',
    payload: { appointmentId, organizationId }
  }),
  appointmentRescheduled: (appointmentId, organizationId, meta = {}) => ({
    name: 'appointment.rescheduled',
    payload: { appointmentId, organizationId, ...meta }
  }),
  appointmentStatusChanged: (appointmentId, organizationId, status) => ({
    name: 'appointment.statusChanged',
    payload: { appointmentId, organizationId, status }
  }),
  appointmentCancelled: (appointmentId, organizationId, meta = {}) => ({
    name: 'appointment.cancelled',
    payload: { appointmentId, organizationId, ...meta }
  })
};
