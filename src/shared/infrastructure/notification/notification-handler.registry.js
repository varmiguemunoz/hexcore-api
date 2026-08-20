export const notificationHandlerRegistry = {
  'case.created': (payload) => ({
    type: 'case_created',
    title: 'New Case Created',
    body: `A new case has been opened.`,
    entityType: 'case',
    entityId: payload.caseId,
    actionUrl: `/cases/${payload.caseId}`,
    organizationId: payload.organizationId,
    actorUserId: payload.createdBy ?? null,
    assignedTo: payload.assignedTo ?? null,
    recipientType: 'admins_and_assigned',
    recipientEmail: payload.recipientEmail ?? null,
    recipientPhone: payload.recipientPhone ?? null,
    templatePayload: payload,
    activeChannels: ['inApp', 'email']
  }),

  'case.statusChanged': (payload) => ({
    type: 'case_status_changed',
    title: 'Case Status Updated',
    body: `Case status has been updated to ${payload.newStatus ?? 'a new status'}.`,
    entityType: 'case',
    entityId: payload.caseId,
    actionUrl: `/cases/${payload.caseId}`,
    organizationId: payload.organizationId,
    actorUserId: payload.updatedBy ?? null,
    assignedTo: payload.assignedTo ?? null,
    recipientType: 'admins_and_assigned',
    recipientEmail: payload.recipientEmail ?? null,
    recipientPhone: null,
    templatePayload: payload,
    activeChannels: ['inApp', 'email']
  }),

  'case.archived': (payload) => ({
    type: 'case_archived',
    title: 'Case Archived',
    body: `A case has been archived.`,
    entityType: 'case',
    entityId: payload.caseId,
    actionUrl: `/cases/${payload.caseId}`,
    organizationId: payload.organizationId,
    actorUserId: payload.archivedBy ?? null,
    assignedTo: null,
    recipientType: 'admins_only',
    recipientEmail: null,
    recipientPhone: null,
    templatePayload: payload,
    activeChannels: ['inApp', 'email']
  }),

  'case.restored': (payload) => ({
    type: 'case_restored',
    title: 'Case Restored',
    body: `A case has been restored from archive.`,
    entityType: 'case',
    entityId: payload.caseId,
    actionUrl: `/cases/${payload.caseId}`,
    organizationId: payload.organizationId,
    actorUserId: payload.restoredBy ?? null,
    assignedTo: null,
    recipientType: 'admins_only',
    recipientEmail: null,
    recipientPhone: null,
    templatePayload: payload,
    activeChannels: ['inApp']
  }),

  'lead.created': (payload) => ({
    type: 'lead_created',
    title: 'New Lead Received',
    body: `A new lead has been submitted.`,
    entityType: 'lead',
    entityId: payload.id ?? payload.leadId,
    actionUrl: `/leads/${payload.id ?? payload.leadId}`,
    organizationId: payload.organizationId,
    actorUserId: payload.createdBy ?? null,
    assignedTo: payload.assignedIntakeCoordinatorId ?? null,
    recipientType: 'admins_and_assigned',
    recipientEmail: payload.recipientEmail ?? null,
    recipientPhone: payload.recipientPhone ?? null,
    templatePayload: payload,
    activeChannels: ['inApp']
  }),

  'lead.statusChanged': (payload) => ({
    type: 'lead_status_changed',
    title: 'Lead Status Updated',
    body: `Lead status has changed to ${payload.newStatus ?? 'a new status'}.`,
    entityType: 'lead',
    entityId: payload.leadId ?? payload.id,
    actionUrl: `/leads/${payload.leadId ?? payload.id}`,
    organizationId: payload.organizationId,
    actorUserId: payload.updatedBy ?? null,
    assignedTo: payload.assignedTo ?? null,
    recipientType: 'admins_and_assigned',
    recipientEmail: payload.recipientEmail ?? null,
    recipientPhone: null,
    templatePayload: payload,
    activeChannels: ['inApp']
  }),

  'lead.converted': (payload) => ({
    type: 'lead_converted',
    title: 'Lead Converted to Case',
    body: `A lead has been successfully converted to a case.`,
    entityType: 'lead',
    entityId: payload.leadId ?? payload.id,
    actionUrl: payload.caseId ? `/cases/${payload.caseId}` : `/leads/${payload.leadId ?? payload.id}`,
    organizationId: payload.organizationId,
    actorUserId: payload.convertedBy ?? null,
    assignedTo: payload.assignedTo ?? null,
    recipientType: 'admins_and_assigned',
    recipientEmail: payload.recipientEmail ?? null,
    recipientPhone: payload.recipientPhone ?? null,
    templatePayload: payload,
    activeChannels: ['inApp']
  }),

  'appointment.created': (payload) => ({
    type: 'appointment_created',
    title: 'Appointment Scheduled',
    body: `A new appointment has been scheduled.`,
    entityType: 'appointment',
    entityId: payload.appointmentId,
    actionUrl: `/calendar`,
    organizationId: payload.organizationId,
    actorUserId: payload.createdBy ?? null,
    assignedTo: payload.providerId ?? null,
    recipientType: 'admins_and_assigned',
    recipientEmail: payload.recipientEmail ?? null,
    recipientPhone: payload.recipientPhone ?? null,
    templatePayload: payload,
    activeChannels: ['inApp', 'email']
  }),

  'appointment.rescheduled': (payload) => ({
    type: 'appointment_rescheduled',
    title: 'Appointment Rescheduled',
    body: `An appointment has been rescheduled.`,
    entityType: 'appointment',
    entityId: payload.appointmentId,
    actionUrl: `/calendar`,
    organizationId: payload.organizationId,
    actorUserId: payload.updatedBy ?? null,
    assignedTo: payload.providerId ?? null,
    recipientType: 'admins_and_assigned',
    recipientEmail: payload.recipientEmail ?? null,
    recipientPhone: payload.recipientPhone ?? null,
    templatePayload: payload,
    activeChannels: ['inApp', 'email']
  }),

  'appointment.cancelled': (payload) => ({
    type: 'appointment_cancelled',
    title: 'Appointment Cancelled',
    body: `An appointment has been cancelled.`,
    entityType: 'appointment',
    entityId: payload.appointmentId,
    actionUrl: `/calendar`,
    organizationId: payload.organizationId,
    actorUserId: payload.cancelledBy ?? null,
    assignedTo: payload.providerId ?? null,
    recipientType: 'admins_and_assigned',
    recipientEmail: payload.recipientEmail ?? null,
    recipientPhone: payload.recipientPhone ?? null,
    templatePayload: payload,
    activeChannels: ['inApp', 'email']
  }),

  'walkin.checked_in': (payload) => ({
    type: 'walkin_checked_in',
    title: 'Walk-in Check-in',
    body: `${payload.guestName ?? 'A patient'} has checked in at the walk-in queue.`,
    entityType: 'walkin',
    entityId: payload.walkinId ?? null,
    actionUrl: `/walkin`,
    organizationId: payload.organizationId,
    actorUserId: null,
    assignedTo: null,
    recipientType: 'admins_only',
    recipientEmail: null,
    recipientPhone: payload.recipientPhone ?? null,
    templatePayload: payload,
    activeChannels: ['inApp']
  }),

  'walkin.called': (payload) => ({
    type: 'walkin_called',
    title: 'Walk-in Patient Called',
    body: `${payload.guestName ?? 'A patient'} has been called from the walk-in queue.`,
    entityType: 'walkin',
    entityId: payload.walkinId ?? null,
    actionUrl: `/walkin`,
    organizationId: payload.organizationId,
    actorUserId: payload.calledBy ?? null,
    assignedTo: null,
    recipientType: 'admins_only',
    recipientEmail: null,
    recipientPhone: payload.recipientPhone ?? null,
    templatePayload: payload,
    activeChannels: ['inApp']
  }),

  // ── Case ─────────────────────────────────────────────────────────────────────

  'case.deleted': (payload) => ({
    type: 'case_deleted',
    title: 'Case Deleted',
    body: `Case ${payload.caseNumber ?? payload.caseId} has been permanently deleted.`,
    entityType: 'case',
    entityId: payload.caseId,
    actionUrl: `/cases`,
    organizationId: payload.organizationId,
    actorUserId: payload.deletedBy ?? null,
    assignedTo: null,
    recipientType: 'admins_only',
    recipientEmail: null,
    recipientPhone: null,
    templatePayload: payload,
    activeChannels: ['inApp', 'email']
  }),

  // ── Clinic ───────────────────────────────────────────────────────────────────

  'clinic.created': (payload) => ({
    type: 'clinic_created',
    title: 'Clinic Created',
    body: `A new clinic "${payload.locationName ?? payload.clinicId}" has been added.`,
    entityType: 'clinic',
    entityId: payload.clinicId,
    actionUrl: `/clinics/${payload.clinicId}`,
    organizationId: payload.organizationId,
    actorUserId: payload.createdBy ?? null,
    assignedTo: null,
    recipientType: 'admins_only',
    recipientEmail: null,
    recipientPhone: null,
    templatePayload: payload,
    activeChannels: ['inApp', 'email']
  }),

  'clinic.updated': (payload) => ({
    type: 'clinic_updated',
    title: 'Clinic Updated',
    body: `Clinic "${payload.locationName ?? payload.clinicId}" has been updated.`,
    entityType: 'clinic',
    entityId: payload.clinicId,
    actionUrl: `/clinics/${payload.clinicId}`,
    organizationId: payload.organizationId,
    actorUserId: payload.updatedBy ?? null,
    assignedTo: null,
    recipientType: 'admins_only',
    recipientEmail: null,
    recipientPhone: null,
    templatePayload: payload,
    activeChannels: ['inApp', 'email']
  }),

  'clinic.deleted': (payload) => ({
    type: 'clinic_deleted',
    title: 'Clinic Deleted',
    body: `Clinic "${payload.locationName ?? payload.clinicId}" has been deleted.`,
    entityType: 'clinic',
    entityId: payload.clinicId,
    actionUrl: `/clinics`,
    organizationId: payload.organizationId,
    actorUserId: payload.deletedBy ?? null,
    assignedTo: null,
    recipientType: 'admins_only',
    recipientEmail: null,
    recipientPhone: null,
    templatePayload: payload,
    activeChannels: ['inApp', 'email']
  }),

  // ── Lead ─────────────────────────────────────────────────────────────────────

  'lead.deleted': (payload) => ({
    type: 'lead_deleted',
    title: 'Lead Deleted',
    body: `Lead ${payload.firstName ?? ''} ${payload.lastName ?? ''} has been deleted.`.trim(),
    entityType: 'lead',
    entityId: payload.id ?? payload.leadId,
    actionUrl: `/leads`,
    organizationId: payload.organizationId,
    actorUserId: payload.deletedBy ?? null,
    assignedTo: null,
    recipientType: 'admins_only',
    recipientEmail: null,
    recipientPhone: null,
    templatePayload: payload,
    activeChannels: ['inApp', 'email']
  }),

  'lead.converted': (payload) => ({
    type: 'lead_converted',
    title: 'Lead Converted to Case',
    body: `Lead ${payload.leadName ?? payload.leadId} has been converted to case ${payload.caseNumber ?? payload.caseId}.`,
    entityType: 'lead',
    entityId: payload.leadId ?? payload.id,
    actionUrl: payload.caseId ? `/cases/${payload.caseId}` : `/leads/${payload.leadId ?? payload.id}`,
    organizationId: payload.organizationId,
    actorUserId: payload.convertedBy ?? null,
    assignedTo: payload.assignedTo ?? null,
    recipientType: 'admins_only',
    recipientEmail: null,
    recipientPhone: null,
    templatePayload: payload,
    activeChannels: ['inApp', 'email']
  }),

  // ── Organization ─────────────────────────────────────────────────────────────

  'organization.updated': (payload) => ({
    type: 'organization_updated',
    title: 'Organization Updated',
    body: `Organization "${payload.companyName ?? payload.organizationId}" has been updated.`,
    entityType: 'organization',
    entityId: payload.organizationId,
    actionUrl: `/settings/organization`,
    organizationId: payload.organizationId,
    actorUserId: payload.ownerId ?? null,
    assignedTo: null,
    recipientType: 'admins_only',
    recipientEmail: null,
    recipientPhone: null,
    templatePayload: payload,
    activeChannels: ['inApp', 'email']
  }),

  'organization.deleted': (payload) => ({
    type: 'organization_deleted',
    title: 'Organization Deleted',
    body: `Organization "${payload.companyName ?? payload.organizationId}" has been deactivated.`,
    entityType: 'organization',
    entityId: payload.organizationId,
    actionUrl: `/settings`,
    organizationId: payload.organizationId,
    actorUserId: payload.ownerId ?? null,
    assignedTo: null,
    recipientType: 'admins_only',
    recipientEmail: null,
    recipientPhone: null,
    templatePayload: payload,
    activeChannels: ['inApp', 'email']
  }),

  // ── Partner ──────────────────────────────────────────────────────────────────

  'partner.created': (payload) => ({
    type: 'partner_created',
    title: 'Partner Created',
    body: `New partner "${payload.organizationName ?? payload.id}" has been added.`,
    entityType: 'partner',
    entityId: payload.id,
    actionUrl: `/partners/${payload.id}`,
    organizationId: payload.organizationId,
    actorUserId: payload.createdBy ?? null,
    assignedTo: null,
    recipientType: 'admins_only',
    recipientEmail: null,
    recipientPhone: null,
    templatePayload: payload,
    activeChannels: ['inApp', 'email']
  }),

  'partner.updated': (payload) => ({
    type: 'partner_updated',
    title: 'Partner Updated',
    body: `Partner "${payload.organizationName ?? payload.id}" has been updated.`,
    entityType: 'partner',
    entityId: payload.id,
    actionUrl: `/partners/${payload.id}`,
    organizationId: payload.organizationId,
    actorUserId: payload.updatedBy ?? null,
    assignedTo: null,
    recipientType: 'admins_only',
    recipientEmail: null,
    recipientPhone: null,
    templatePayload: payload,
    activeChannels: ['inApp', 'email']
  }),

  'partner.deleted': (payload) => ({
    type: 'partner_deleted',
    title: 'Partner Deleted',
    body: `Partner "${payload.organizationName ?? payload.id}" has been deleted.`,
    entityType: 'partner',
    entityId: payload.id,
    actionUrl: `/partners`,
    organizationId: payload.organizationId,
    actorUserId: payload.deletedBy ?? null,
    assignedTo: null,
    recipientType: 'admins_only',
    recipientEmail: null,
    recipientPhone: null,
    templatePayload: payload,
    activeChannels: ['inApp', 'email']
  }),

  // ── Order ────────────────────────────────────────────────────────────────────

  'order.created': (payload) => ({
    type: 'order_created',
    title: 'Order Received',
    body: `A new medical order has been submitted.`,
    entityType: 'order',
    entityId: payload.id,
    actionUrl: `/orders/${payload.id}`,
    organizationId: payload.organizationId,
    actorUserId: payload.createdBy ?? null,
    assignedTo: null,
    recipientType: 'admins_only',
    recipientEmail: payload.patientDetails?.email ?? null,
    recipientPhone: null,
    templatePayload: payload,
    activeChannels: ['email']
  })
};
