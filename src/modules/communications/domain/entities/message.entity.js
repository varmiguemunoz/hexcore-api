import { EmptyMessageBodyError } from '../communications.errors.js';

const SUPPORTED_CHANNELS = ['sms', 'note', 'call'];

const SMS_OPT_OUT_KEYWORDS = new Set(['STOP', 'STOPALL', 'UNSUBSCRIBE', 'CANCEL', 'END', 'QUIT']);
const SMS_OPT_IN_KEYWORDS = new Set(['START', 'UNSTOP', 'YES']);

export class MessageEntity {
  constructor(props = {}) {
    this.id = props.id;
    this.conversationId = props.conversationId;
    this.organizationId = props.organizationId;
    this.direction = props.direction;
    this.channel = props.channel;
    this.body = props.body;
    this.status = props.status ?? 'pending';
    this.from = props.from;
    this.to = props.to;
    this.sentByUserId = props.sentByUserId ?? null;
    this.twilioMessageSid = props.twilioMessageSid ?? null;
    this.sesMessageId = props.sesMessageId ?? null;
    this.failureReason = props.failureReason ?? null;
    this.readAt = props.readAt ?? null;
    this.deliveredAt = props.deliveredAt ?? null;
    this.metadata = props.metadata ?? null;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
    this.sentByUser = props.sentByUser;
  }

  static assertBodyNotEmpty(body) {
    if (!body || !String(body).trim()) throw new EmptyMessageBodyError();
  }

  static detectSmsConsentAction(body) {
    const normalized = String(body || '')
      .trim()
      .replace(/[.!?,;:]+$/, '')
      .trim()
      .toUpperCase();
    if (SMS_OPT_OUT_KEYWORDS.has(normalized)) return 'opt_out';
    if (SMS_OPT_IN_KEYWORDS.has(normalized)) return 'opt_in';
    return null;
  }

  static assertChannelValid(channel) {
    if (!SUPPORTED_CHANNELS.includes(channel)) {
      throw new Error(`Unsupported channel '${channel}'. Must be one of: ${SUPPORTED_CHANNELS.join(', ')}`);
    }
  }

  markDelivered() {
    this.status = 'delivered';
    this.deliveredAt = new Date();
    return this;
  }

  markFailed(reason) {
    this.status = 'failed';
    this.failureReason = reason ?? 'Unknown error';
    return this;
  }

  markRead() {
    this.status = 'read';
    this.readAt = new Date();
    return this;
  }
}
