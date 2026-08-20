import {
  getPrismaClient,
  toConversationDomain,
  toMessageDomain,
  toContactDomain,
  toA2pRegistrationDomain,
  toA2pConsentAttestationDomain
} from './communications-repository.helpers.js';

const CONVERSATION_CONTACT_SELECT = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  type: true,
  tags: true,
  dndSms: true,
  dndEmail: true,
  dndCalls: true,
  dndAi: true
};

const ASSIGNED_TO_SELECT = {
  id: true,
  firstName: true,
  lastName: true
};

const SENT_BY_USER_SELECT = {
  id: true,
  firstName: true,
  lastName: true
};

export class CommunicationsRepository {
  constructor({ prisma }) {
    this._prisma = prisma;
  }

  async getConversations({ organizationId, assignedToId, status, unreadOnly, tags, page, limit }) {
    const skip = (page - 1) * limit;
    const where = { organizationId };
    if (assignedToId) where.assignedToId = assignedToId;
    if (status) where.status = status;
    if (unreadOnly) where.unreadCount = { gt: 0 };
    if (tags && tags.length > 0) {
      where.AND = tags.map((tag) => ({
        tags: { array_contains: tag }
      }));
    }

    const [rows, total] = await Promise.all([
      this._prisma.commConversation.findMany({
        where,
        skip,
        take: limit,
        orderBy: { lastMessageAt: 'desc' },
        include: {
          contact: { select: CONVERSATION_CONTACT_SELECT },
          assignedTo: { select: ASSIGNED_TO_SELECT }
        }
      }),
      this._prisma.commConversation.count({ where })
    ]);

    return {
      data: rows.map(toConversationDomain),
      total,
      page,
      limit
    };
  }

  async getConversationById({ organizationId, conversationId, page = 1, limit = 10 }) {
    const skip = (page - 1) * limit;
    const row = await this._prisma.commConversation.findFirst({
      where: { id: conversationId, organizationId },
      include: {
        contact: { select: CONVERSATION_CONTACT_SELECT },
        assignedTo: { select: ASSIGNED_TO_SELECT },
        messages: {
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
          include: { sentByUser: { select: SENT_BY_USER_SELECT } }
        },
        _count: { select: { messages: true } }
      }
    });
    if (!row) return null;
    return {
      conversation: toConversationDomain(row),
      messagesTotal: row._count.messages
    };
  }

  async getOrCreateConversation({ organizationId, contactId }, { transaction } = {}) {
    const prisma = getPrismaClient(this._prisma, transaction);
    const existing = await prisma.commConversation.findUnique({
      where: { organizationId_contactId: { organizationId, contactId } }
    });
    if (existing) return toConversationDomain(existing);

    const created = await prisma.commConversation.create({
      data: { organizationId, contactId }
    });
    return toConversationDomain(created);
  }

  async updateConversation(conversationId, data, { transaction } = {}) {
    const prisma = getPrismaClient(this._prisma, transaction);
    const row = await prisma.commConversation.update({
      where: { id: conversationId },
      data
    });
    return toConversationDomain(row);
  }

  async createMessage(
    {
      conversationId,
      organizationId,
      direction,
      channel,
      body,
      status,
      from,
      to,
      sentByUserId,
      twilioMessageSid,
      sesMessageId,
      attachments
    },
    { transaction } = {}
  ) {
    const prisma = getPrismaClient(this._prisma, transaction);
    const metadata = attachments && attachments.length > 0 ? { attachments } : undefined;

    const row = await prisma.commMessage.create({
      data: {
        conversationId,
        organizationId,
        direction,
        channel,
        body,
        status: status ?? 'pending',
        from,
        to,
        sentByUserId: sentByUserId ?? null,
        twilioMessageSid: twilioMessageSid ?? null,
        sesMessageId: sesMessageId ?? null,
        ...(metadata ? { metadata } : {})
      },
      include: { sentByUser: { select: SENT_BY_USER_SELECT } }
    });
    return toMessageDomain(row);
  }

  async getConversationNotes({ organizationId, conversationId, page = 1, limit = 50 }) {
    const skip = (page - 1) * limit;
    const where = { conversationId, organizationId, channel: 'note' };

    const [rows, total] = await Promise.all([
      this._prisma.commMessage.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { sentByUser: { select: SENT_BY_USER_SELECT } }
      }),
      this._prisma.commMessage.count({ where })
    ]);

    return {
      data: rows.map(toMessageDomain),
      total,
      page,
      limit
    };
  }

  async getNoteById({ organizationId, conversationId, noteId }) {
    const row = await this._prisma.commMessage.findFirst({
      where: { id: noteId, conversationId, organizationId, channel: 'note' },
      include: { sentByUser: { select: SENT_BY_USER_SELECT } }
    });
    return toMessageDomain(row);
  }

  async updateMessage(messageId, { body }, { transaction } = {}) {
    const prisma = getPrismaClient(this._prisma, transaction);
    const row = await prisma.commMessage.update({
      where: { id: messageId },
      data: { body },
      include: { sentByUser: { select: SENT_BY_USER_SELECT } }
    });
    return toMessageDomain(row);
  }

  async deleteMessage(messageId, { transaction } = {}) {
    const prisma = getPrismaClient(this._prisma, transaction);
    await prisma.commMessage.delete({ where: { id: messageId } });
  }

  async findMessageByTwilioSid({ organizationId, twilioMessageSid }) {
    const row = await this._prisma.commMessage.findFirst({
      where: { organizationId, twilioMessageSid }
    });
    return toMessageDomain(row);
  }

  async updateMessageStatus(
    messageId,
    { status, twilioMessageSid, sesMessageId, failureReason },
    { transaction } = {}
  ) {
    const prisma = getPrismaClient(this._prisma, transaction);
    const data = { status };
    if (twilioMessageSid !== undefined) data.twilioMessageSid = twilioMessageSid;
    if (sesMessageId !== undefined) data.sesMessageId = sesMessageId;
    if (failureReason !== undefined) data.failureReason = failureReason;
    if (status === 'delivered') data.deliveredAt = new Date();
    if (status === 'read') data.readAt = new Date();

    const row = await prisma.commMessage.update({
      where: { id: messageId },
      data
    });
    return toMessageDomain(row);
  }

  async markConversationMessagesRead(conversationId, { transaction } = {}) {
    const prisma = getPrismaClient(this._prisma, transaction);
    await prisma.commMessage.updateMany({
      where: { conversationId, direction: 'inbound', readAt: null },
      data: { status: 'read', readAt: new Date() }
    });
  }

  async getContactById({ organizationId, contactId }) {
    const row = await this._prisma.contact.findFirst({
      where: { id: contactId, organizationId, active: true },
      include: {
        commConversations: {
          orderBy: { lastMessageAt: 'desc' },
          take: 10
        }
      }
    });
    return toContactDomain(row);
  }

  async findContactByPhone({ organizationId, phone }) {
    const row = await this._prisma.contact.findFirst({
      where: { organizationId, phone, active: true }
    });
    return toContactDomain(row);
  }

  async findContactByEmail({ organizationId, email }) {
    const row = await this._prisma.contact.findFirst({
      where: { organizationId, email, active: true }
    });
    return toContactDomain(row);
  }

  async getContacts({ organizationId, search, type, page, limit }) {
    const skip = (page - 1) * limit;
    const where = { organizationId, active: true };
    if (type) where.type = type;
    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
        { companyName: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [rows, total] = await Promise.all([
      this._prisma.contact.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }]
      }),
      this._prisma.contact.count({ where })
    ]);

    return {
      data: rows.map(toContactDomain),
      total,
      page,
      limit
    };
  }

  async createContact(
    { organizationId, type, firstName, lastName, email, phone, companyName, tags, notes, createdFrom },
    { transaction } = {}
  ) {
    const prisma = getPrismaClient(this._prisma, transaction);
    const row = await prisma.contact.create({
      data: {
        organizationId,
        type,
        firstName,
        lastName,
        email,
        phone,
        companyName,
        tags,
        notes,
        createdFrom: createdFrom ?? 'communications'
      }
    });
    return toContactDomain(row);
  }

  async updateContact(contactId, organizationId, data, { transaction } = {}) {
    const prisma = getPrismaClient(this._prisma, transaction);
    const row = await prisma.contact.update({
      where: { id: contactId },
      data
    });
    return toContactDomain(row);
  }

  async searchConversations({ organizationId, query, page, limit }) {
    const skip = (page - 1) * limit;
    const term = String(query || '').trim();

    const contactMatchIds = await this._prisma.contact.findMany({
      where: {
        organizationId,
        active: true,
        OR: [
          { firstName: { contains: term, mode: 'insensitive' } },
          { lastName: { contains: term, mode: 'insensitive' } },
          { email: { contains: term, mode: 'insensitive' } },
          { phone: { contains: term, mode: 'insensitive' } },
          { companyName: { contains: term, mode: 'insensitive' } }
        ]
      },
      select: { id: true }
    });

    const contactIds = contactMatchIds.map((c) => c.id);

    const messageMatchConvIds = await this._prisma.commMessage.findMany({
      where: {
        organizationId,
        body: { contains: term, mode: 'insensitive' }
      },
      select: { conversationId: true },
      distinct: ['conversationId']
    });

    const convIdsFromMessages = messageMatchConvIds.map((m) => m.conversationId);

    const where = {
      organizationId,
      OR: [
        ...(contactIds.length ? [{ contactId: { in: contactIds } }] : []),
        ...(convIdsFromMessages.length ? [{ id: { in: convIdsFromMessages } }] : [])
      ]
    };

    if (!where.OR.length) {
      return { data: [], total: 0, page, limit };
    }

    const [rows, total] = await Promise.all([
      this._prisma.commConversation.findMany({
        where,
        skip,
        take: limit,
        orderBy: { lastMessageAt: 'desc' },
        include: {
          contact: { select: CONVERSATION_CONTACT_SELECT },
          assignedTo: { select: ASSIGNED_TO_SELECT }
        }
      }),
      this._prisma.commConversation.count({ where })
    ]);

    return { data: rows.map(toConversationDomain), total, page, limit };
  }

  async findLeadPatientPhone({ organizationId, leadId }) {
    const lead = await this._prisma.lead.findFirst({
      where: { id: leadId, organizationId, deletedAt: null },
      include: {
        patient: {
          select: { id: true, firstName: true, lastName: true, phone: true, email: true }
        }
      }
    });
    if (!lead || !lead.patient) return null;
    return {
      leadId: lead.id,
      patientId: lead.patient.id,
      firstName: lead.patient.firstName,
      lastName: lead.patient.lastName,
      phone: lead.patient.phone,
      email: lead.patient.email
    };
  }

  async getA2pRegistration({ organizationId }) {
    const row = await this._prisma.commA2pRegistration.findUnique({
      where: { organizationId }
    });
    return toA2pRegistrationDomain(row);
  }

  async upsertA2pRegistration({ organizationId, data }, { transaction } = {}) {
    const prisma = getPrismaClient(this._prisma, transaction);
    const row = await prisma.commA2pRegistration.upsert({
      where: { organizationId },
      create: { organizationId, ...data },
      update: data
    });
    return toA2pRegistrationDomain(row);
  }

  async updateA2pRegistration({ organizationId, data }, { transaction } = {}) {
    const prisma = getPrismaClient(this._prisma, transaction);
    const row = await prisma.commA2pRegistration.update({
      where: { organizationId },
      data
    });
    return toA2pRegistrationDomain(row);
  }

  async createA2pConsentAttestation(
    { organizationId, leadSource, leadSourceDescription, consentConfirmed, campaignSnapshot, attestedByUserId },
    { transaction } = {}
  ) {
    const prisma = getPrismaClient(this._prisma, transaction);
    const row = await prisma.commA2pConsentAttestation.create({
      data: {
        organizationId,
        leadSource,
        leadSourceDescription: leadSourceDescription ?? null,
        consentConfirmed: consentConfirmed ?? false,
        campaignSnapshot: campaignSnapshot ?? null,
        attestedByUserId
      }
    });
    return toA2pConsentAttestationDomain(row);
  }

  async claimCampaignCreation({ organizationId, fromStatuses }) {
    const result = await this._prisma.commA2pRegistration.updateMany({
      where: {
        organizationId,
        campaignSid: null,
        status: { in: fromStatuses }
      },
      data: { status: 'CAMPAIGN_CREATING' }
    });
    return result.count === 1;
  }

  async findA2pRegistrationsByStatus({ status }) {
    const statuses = Array.isArray(status) ? status : [status];
    const rows = await this._prisma.commA2pRegistration.findMany({
      where: { status: { in: statuses } }
    });
    return rows.map(toA2pRegistrationDomain);
  }

  async findA2pRegistrationsNeedingSync() {
    const rows = await this._prisma.commA2pRegistration.findMany({
      where: {
        // Never sync mock registrations — they are for local/dev testing only.
        isMock: false,
        OR: [
          { status: { in: ['PENDING_BRAND_APPROVAL', 'CAMPAIGN_FAILED'] } },
          {
            status: 'ACTIVE',
            campaignSid: { not: null },
            OR: [{ campaignStatus: null }, { campaignStatus: { not: 'VERIFIED' } }]
          },
          // Stuck SUBMITTING with pending profile / trust product — poll their Twilio
          // status so early-stage rejections surface as FAILED instead of "Under Review".
          {
            status: 'SUBMITTING',
            OR: [
              {
                customerProfileSid: { not: null },
                OR: [{ customerProfileStatus: null }, { customerProfileStatus: { notIn: ['twilio-approved', 'twilio-rejected'] } }]
              },
              {
                trustProductSid: { not: null },
                OR: [{ trustProductStatus: null }, { trustProductStatus: { notIn: ['twilio-approved', 'twilio-rejected'] } }]
              }
            ]
          }
        ]
      }
    });
    return rows.map(toA2pRegistrationDomain);
  }

  async getOrgOwnerEmail({ organizationId }) {
    const row = await this._prisma.organizationUser.findFirst({
      where: {
        organizationId,
        inviteStatus: 'accepted',
        role: { name: 'owner' },
        user: { status: 'active' }
      },
      orderBy: { id: 'asc' },
      select: {
        user: { select: { email: true } }
      }
    });
    return row?.user?.email ?? null;
  }
}
