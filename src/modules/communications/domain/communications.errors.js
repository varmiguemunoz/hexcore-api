import { NotFoundError, BadRequestError } from '../../../shared/errors/app.error.js';

export class ConversationNotFoundError extends NotFoundError {
  constructor(message = 'Conversation not found') {
    super(message);
    this.code = 'CONVERSATION_NOT_FOUND';
  }
}

export class EmailContactNotFoundError extends NotFoundError {
  constructor(message = 'Email contact not found') {
    super(message);
    this.code = 'EMAIL_CONTACT_NOT_FOUND';
  }
}

export class ContactAlreadyExistsError extends BadRequestError {
  constructor(message = 'Contact with provided details already exists') {
    super(message);
    this.code = 'CONTACT_ALREADY_EXISTS';
  }
}

export class CommContactNotFoundError extends NotFoundError {
  constructor(message = 'Contact not found') {
    super(message);
    this.code = 'COMM_CONTACT_NOT_FOUND';
  }
}

export class ConversationNoteNotFoundError extends NotFoundError {
  constructor(message = 'Note not found') {
    super(message);
    this.code = 'CONVERSATION_NOTE_NOT_FOUND';
  }
}

export class MessageSendFailedError extends BadRequestError {
  constructor(message = 'Failed to send message') {
    super(message);
    this.code = 'MESSAGE_SEND_FAILED';
  }
}

export class ContactDndError extends BadRequestError {
  constructor(channel = 'sms') {
    super(`Contact has Do Not Disturb enabled for ${channel}`);
    this.code = 'CONTACT_DND_ACTIVE';
  }
}

export class ConversationClosedError extends BadRequestError {
  constructor(status = 'closed') {
    super(`Cannot send to a ${status} conversation. Reopen it first.`);
    this.code = 'CONVERSATION_CLOSED';
  }
}

export class InvalidContactAddressError extends BadRequestError {
  constructor(channel = 'sms') {
    super(`Contact does not have a ${channel === 'sms' ? 'phone number' : 'email address'} for channel ${channel}`);
    this.code = 'INVALID_CONTACT_ADDRESS';
  }
}

export class InvalidStatusTransitionError extends BadRequestError {
  constructor(from, to) {
    super(`Invalid status transition from '${from}' to '${to}'`);
    this.code = 'INVALID_STATUS_TRANSITION';
  }
}

export class EmptyMessageBodyError extends BadRequestError {
  constructor() {
    super('Message body cannot be empty');
    this.code = 'EMPTY_MESSAGE_BODY';
  }
}

export class InvalidPhoneNumberError extends BadRequestError {
  constructor(phone = '') {
    super(`Invalid phone number: '${phone}'`);
    this.code = 'INVALID_PHONE_NUMBER';
  }
}

export class NoDndFieldsProvidedError extends BadRequestError {
  constructor() {
    super('At least one DND field must be provided');
    this.code = 'NO_DND_FIELDS_PROVIDED';
  }
}

export class CallFailedError extends BadRequestError {
  constructor(message = 'Failed to initiate call') {
    super(message);
    this.code = 'CALL_FAILED';
  }
}

export class LeadNotFoundError extends NotFoundError {
  constructor(message = 'Lead not found') {
    super(message);
    this.code = 'LEAD_NOT_FOUND';
  }
}

export class InvalidTagsError extends BadRequestError {
  constructor(message = 'Invalid tags') {
    super(message);
    this.code = 'INVALID_TAGS';
  }
}

const TWILIO_ERROR_MAP = [
  {
    pattern: /cannot perform this status update/i,
    message: "This registration step was already submitted. Please wait for Twilio to finish processing it."
  },
  {
    pattern: /bundle.*not in the correct state/i,
    message: "The registration bundle is not in the expected state. Please contact support."
  },
  {
    pattern: /customer profile evaluation failed/i,
    message: "The customer profile did not pass Twilio's compliance check. Verify your business registration details and try again."
  },
  {
    pattern: /trust product evaluation failed/i,
    message: "The A2P trust product did not pass evaluation. Check that all business details are accurate and try again."
  },
  {
    pattern: /Missing ISV primary profile/i,
    message: "The messaging account is not fully configured. Please contact support."
  }
];

export function mapTwilioError(rawMessage) {
  if (!rawMessage) return 'A2P registration failed. Please review your business details or contact support.';
  for (const { pattern, message } of TWILIO_ERROR_MAP) {
    if (pattern.test(rawMessage)) return message;
  }
  return 'A2P registration failed. Please review your business details or contact support if the issue persists.';
}

export class A2pRegistrationError extends BadRequestError {
  constructor(message = 'A2P registration failed') {
    super(message);
    this.code = 'A2P_REGISTRATION_FAILED';
  }
}

export class A2pSoleProprietorNotSupportedError extends BadRequestError {
  constructor(message = 'Sole proprietor registration is not supported. An EIN is required.') {
    super(message);
    this.code = 'A2P_SOLE_PROP_NOT_SUPPORTED';
  }
}

export class A2pAlreadyActiveError extends BadRequestError {
  constructor(message = 'A2P registration already exists and cannot be restarted') {
    super(message);
    this.code = 'A2P_ALREADY_ACTIVE';
  }
}

export class A2pRegistrationNotFoundError extends NotFoundError {
  constructor(message = 'A2P registration not found') {
    super(message);
    this.code = 'A2P_REGISTRATION_NOT_FOUND';
  }
}

export class A2pCampaignNotResubmittableError extends BadRequestError {
  constructor(message = 'Campaign can only be resubmitted when the campaign registration has failed') {
    super(message);
    this.code = 'A2P_CAMPAIGN_NOT_RESUBMITTABLE';
  }
}

export class A2pSmsNotApprovedError extends BadRequestError {
  constructor(message = 'SMS sending is not enabled for this organization until the A2P 10DLC campaign is approved') {
    super(message);
    this.code = 'A2P_SMS_NOT_APPROVED';
  }
}

export class A2pMockRegistrationBlockedError extends BadRequestError {
  constructor(
    message = 'Cannot create a mock A2P registration: a real registration already exists for this organization'
  ) {
    super(message);
    this.code = 'A2P_MOCK_REGISTRATION_BLOCKED';
  }
}
