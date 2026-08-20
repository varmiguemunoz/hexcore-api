import { CommunicationsRepository } from './infrastructure/communications.repository.js';
import { createTwilioInboundPlugin } from './infrastructure/twilio-inbound.adapter.js';

import { GetConversationsQuery } from './application/commands/get-conversations.query.js';
import { StartConversationCommand } from './application/commands/start-conversation.command.js';
import { GetConversationByIdQuery } from './application/commands/get-message.query.js';
import { SendMessageCommand } from './application/commands/send-message.command.js';
import { MarkConversationReadCommand } from './application/commands/mark-conversation-read.command.js';
import { UpdateConversationStatusCommand } from './application/commands/update-conversation-status.command.js';
import { GetCommContactsQuery } from './application/commands/get-contacts.query.js';
import { GetCommContactByIdQuery } from './application/commands/get-contact-by-id.query.js';
import { CreateCommContactCommand } from './application/commands/create-comm-contact.command.js';
import { UpdateContactDndCommand } from './application/commands/update-contact-dnd.command.js';
import { SearchCommunicationsQuery } from './application/commands/search-communications.query.js';
import { AddConversationNoteCommand } from './application/commands/add-conversation-note.command.js';
import { GetConversationNotesQuery } from './application/commands/get-conversation-notes.query.js';
import { UpdateConversationNoteCommand } from './application/commands/update-conversation-note.command.js';
import { DeleteConversationNoteCommand } from './application/commands/delete-conversation-note.command.js';
import { MakeCallToContactCommand } from './application/commands/make-call-to-contact.command.js';
import { MakeCallToLeadCommand } from './application/commands/make-call-to-lead.command.js';
import { UploadCommAttachmentCommand } from './application/commands/upload-comm-attachment.command.js';
import { UpdateConversationTagsCommand } from './application/commands/update-conversation-tags.command.js';
import { GetAvailablePhoneNumbersCommand } from './application/commands/get-available-phone-numbers.command.js';
import { RegisterA2pCommand } from './application/commands/register-a2p.command.js';
import { GetA2pRegistrationCommand } from './application/commands/get-a2p-registration.command.js';
import { ResubmitA2pCampaignCommand } from './application/commands/resubmit-a2p-campaign.command.js';
import { RegisterMockA2pCommand } from './application/commands/register-mock-a2p.command.js';
import { GetOrgOwnerEmailQuery } from './application/commands/get-org-owner-email.query.js';

import { CommunicationsController } from './interface/communications.controller.js';
import { createCommunicationsRouter } from './interface/communications.routes.js';
import { createAuthMiddleware } from '../../shared/middlewares/auth.middleware.js';
import { hasPermission } from '../../shared/middlewares/permission.middleware.js';

import { initiateCall, getCallStatus } from '../../shared/infrastructure/voice/twilio-voice.client.js';
import { UnitOfWork } from '../../shared/infrastructure/database/unit-of-work.js';
import { ENV } from '../../shared/infrastructure/config/env.js';
import { SmsInboundProducer } from '../../shared/infrastructure/queue/producers/sms-inbound.producer.js';
import { SmsStatusCallbackProducer } from '../../shared/infrastructure/queue/producers/sms-status-callback.producer.js';
import { CallStatusProducer } from '../../shared/infrastructure/queue/producers/call-status.producer.js';

export function createCommunicationsModule({ prisma, redisClient, eventBus, verifyToken }) {
  const commRepo = new CommunicationsRepository({ prisma });
  const unitOfWork = new UnitOfWork({ prisma });

  const twilioVoiceClient = { initiateCall, getCallStatus };

  const getConversationsCmd = new GetConversationsQuery({ commRepo });
  const getConversationByIdCmd = new GetConversationByIdQuery({ commRepo });
  const startConversationCmd = new StartConversationCommand({ commRepo });
  const sendMessageCmd = new SendMessageCommand({ unitOfWork, commRepo, eventBus, appBaseUrl: ENV.APP_BASE_URL });
  const markConversationReadCmd = new MarkConversationReadCommand({ unitOfWork, commRepo });
  const updateConversationStatusCmd = new UpdateConversationStatusCommand({ unitOfWork, commRepo, eventBus });
  const getContactsCmd = new GetCommContactsQuery({ commRepo });
  const getContactByIdCmd = new GetCommContactByIdQuery({ commRepo });
  const createContactCmd = new CreateCommContactCommand({ unitOfWork, commRepo, eventBus });
  const updateContactDndCmd = new UpdateContactDndCommand({ unitOfWork, commRepo });
  const smsInboundProducer = new SmsInboundProducer();
  const smsStatusCallbackProducer = new SmsStatusCallbackProducer();
  const callStatusProducer = new CallStatusProducer();
  const searchCommunicationsCmd = new SearchCommunicationsQuery({ commRepo });
  const addConversationNoteCmd = new AddConversationNoteCommand({ unitOfWork, commRepo });
  const getConversationNotesCmd = new GetConversationNotesQuery({ commRepo });
  const updateConversationNoteCmd = new UpdateConversationNoteCommand({ unitOfWork, commRepo });
  const deleteConversationNoteCmd = new DeleteConversationNoteCommand({ unitOfWork, commRepo });
  const makeCallToContactCmd = new MakeCallToContactCommand({
    unitOfWork,
    commRepo,
    eventBus,
    twilioVoiceClient,
    appBaseUrl: ENV.APP_BASE_URL
  });
  const makeCallToLeadCmd = new MakeCallToLeadCommand({
    unitOfWork,
    commRepo,
    eventBus,
    twilioVoiceClient,
    appBaseUrl: ENV.APP_BASE_URL
  });
  const uploadCommAttachmentCmd = new UploadCommAttachmentCommand();
  const updateConversationTagsCmd = new UpdateConversationTagsCommand({ unitOfWork, commRepo });
  const getAvailablePhoneNumbersCmd = new GetAvailablePhoneNumbersCommand();
  const registerA2pCmd = new RegisterA2pCommand({ commRepo, unitOfWork });
  const getA2pRegistrationCmd = new GetA2pRegistrationCommand({ commRepo });
  const resubmitA2pCampaignCmd = new ResubmitA2pCampaignCommand({ commRepo, unitOfWork });
  const registerMockA2pCmd = new RegisterMockA2pCommand({ commRepo, unitOfWork });
  const getOrgOwnerEmailQuery = new GetOrgOwnerEmailQuery({ commRepo });

  const controller = new CommunicationsController({
    getConversationsCmd,
    getConversationByIdCmd,
    startConversationCmd,
    sendMessageCmd,
    markConversationReadCmd,
    updateConversationStatusCmd,
    getContactsCmd,
    getContactByIdCmd,
    createContactCmd,
    updateContactDndCmd,
    searchCommunicationsCmd,
    addConversationNoteCmd,
    getConversationNotesCmd,
    updateConversationNoteCmd,
    deleteConversationNoteCmd,
    makeCallToContactCmd,
    makeCallToLeadCmd,
    uploadCommAttachmentCmd,
    updateConversationTagsCmd,
    getAvailablePhoneNumbersCmd,
    registerA2pCmd,
    getA2pRegistrationCmd,
    resubmitA2pCampaignCmd,
    registerMockA2pCmd
  });

  const validateAuth = createAuthMiddleware({ redisClient, verifyToken });

  const twilioInboundPlugin = createTwilioInboundPlugin({
    smsInboundProducer,
    smsStatusCallbackProducer,
    callStatusProducer
  });

  const router = createCommunicationsRouter({
    controller,
    validateAuth,
    hasPermission,
    twilioInboundPlugin
  });

  const plugin = async (fastify) => {
    await fastify.register(router);
  };

  const getA2pRegistration = (organizationId) => commRepo.getA2pRegistration({ organizationId });

  return { plugin, getOrgOwnerEmailQuery, getA2pRegistration };
}
