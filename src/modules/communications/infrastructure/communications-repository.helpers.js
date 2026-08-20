import { ConversationEntity, MessageEntity } from '../domain/communications.entity.js';
import { A2pRegistrationEntity } from '../domain/entities/a2p-registration.entity.js';
import { unwrapPrismaClient } from '../../../shared/infrastructure/database/prisma/prisma-transaction-context.js';

export const getPrismaClient = (prisma, transaction) => unwrapPrismaClient(transaction) ?? prisma;

export function toConversationDomain(row) {
  if (!row) return null;
  return new ConversationEntity({
    id: row.id,
    organizationId: row.organizationId,
    contactId: row.contactId,
    status: row.status,
    assignedToId: row.assignedToId,
    lastMessageAt: row.lastMessageAt,
    lastMessagePreview: row.lastMessagePreview,
    unreadCount: row.unreadCount,
    tags: Array.isArray(row.tags) ? row.tags : row.tags ? Object.values(row.tags) : [],
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    contact: row.contact
      ? {
          id: row.contact.id,
          firstName: row.contact.firstName,
          lastName: row.contact.lastName,
          email: row.contact.email,
          phone: row.contact.phone,
          type: row.contact.type,
          tags: row.contact.tags,
          dndSms: row.contact.dndSms,
          dndEmail: row.contact.dndEmail,
          dndCalls: row.contact.dndCalls,
          dndAi: row.contact.dndAi
        }
      : undefined,
    assignedTo: row.assignedTo
      ? { id: row.assignedTo.id, firstName: row.assignedTo.firstName, lastName: row.assignedTo.lastName }
      : undefined,
    messages: row.messages ? row.messages.map(toMessageDomain) : undefined
  });
}

export function toMessageDomain(row) {
  if (!row) return null;
  return new MessageEntity({
    id: typeof row.id === 'bigint' ? Number(row.id) : row.id,
    conversationId: row.conversationId,
    organizationId: row.organizationId,
    direction: row.direction,
    channel: row.channel,
    body: row.body,
    status: row.status,
    from: row.from,
    to: row.to,
    sentByUserId: row.sentByUserId,
    twilioMessageSid: row.twilioMessageSid,
    sesMessageId: row.sesMessageId,
    failureReason: row.failureReason,
    readAt: row.readAt,
    deliveredAt: row.deliveredAt,
    metadata: row.metadata,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    sentByUser: row.sentByUser
      ? { id: row.sentByUser.id, firstName: row.sentByUser.firstName, lastName: row.sentByUser.lastName }
      : undefined
  });
}

export function toContactDomain(row) {
  if (!row) return null;
  return {
    id: row.id,
    organizationId: row.organizationId,
    type: row.type,
    firstName: row.firstName,
    lastName: row.lastName,
    email: row.email,
    phone: row.phone,
    companyName: row.companyName,
    tags: row.tags,
    notes: row.notes,
    dndSms: row.dndSms,
    dndEmail: row.dndEmail,
    dndCalls: row.dndCalls,
    dndAi: row.dndAi,
    active: row.active,
    lastActivity: row.lastActivity,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    commConversations: row.commConversations ? row.commConversations.map(toConversationDomain) : undefined
  };
}

export function toA2pConsentAttestationDomain(row) {
  if (!row) return null;
  return {
    id: row.id,
    organizationId: row.organizationId,
    leadSource: row.leadSource,
    leadSourceDescription: row.leadSourceDescription,
    consentConfirmed: row.consentConfirmed,
    campaignSnapshot: row.campaignSnapshot,
    attestedByUserId: row.attestedByUserId,
    attestedAt: row.attestedAt,
    updatedAt: row.updatedAt
  };
}

export function toA2pRegistrationDomain(row) {
  if (!row) return null;
  return new A2pRegistrationEntity({
    id: row.id,
    organizationId: row.organizationId,
    status: row.status,
    customerProfileSid: row.customerProfileSid,
    trustProductSid: row.trustProductSid,
    endUserBizInfoSid: row.endUserBizInfoSid,
    endUserAuthRepSid: row.endUserAuthRepSid,
    addressSid: row.addressSid,
    supportingDocSid: row.supportingDocSid,
    trustProductEndUserSid: row.trustProductEndUserSid,
    customerProfileStatus: row.customerProfileStatus,
    trustProductStatus: row.trustProductStatus,
    brandSid: row.brandSid,
    brandStatus: row.brandStatus,
    messagingServiceSid: row.messagingServiceSid,
    campaignSid: row.campaignSid,
    campaignStatus: row.campaignStatus,
    campaignFailureCount: row.campaignFailureCount,
    phoneNumberSid: row.phoneNumberSid,
    phoneNumber: row.phoneNumber,
    wizardPayload: row.wizardPayload,
    wizardRawData: row.wizardRawData,
    errorMessage: row.errorMessage,
    isMock: row.isMock,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  });
}
