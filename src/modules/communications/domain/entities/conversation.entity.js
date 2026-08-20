import {
  ConversationNotFoundError,
  ConversationClosedError,
  InvalidStatusTransitionError,
  InvalidTagsError
} from '../communications.errors.js';

const VALID_STATUSES = new Set(['open', 'closed', 'archived']);

const ALLOWED_TRANSITIONS = {
  open: new Set(['closed', 'archived']),
  closed: new Set(['open', 'archived']),
  archived: new Set(['open', 'closed'])
};

const MAX_TAGS = 20;
const MAX_TAG_LENGTH = 50;

export class ConversationEntity {
  constructor(props = {}) {
    this.id = props.id;
    this.organizationId = props.organizationId;
    this.contactId = props.contactId;
    this.status = props.status ?? 'open';
    this.assignedToId = props.assignedToId ?? null;
    this.lastMessageAt = props.lastMessageAt ?? null;
    this.lastMessagePreview = props.lastMessagePreview ?? null;
    this.unreadCount = props.unreadCount ?? 0;
    this.tags = props.tags ?? [];
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
    this.contact = props.contact;
    this.assignedTo = props.assignedTo;
    this.messages = props.messages;
  }

  static assertExists(conversation) {
    if (!conversation) throw new ConversationNotFoundError();
  }

  static assertIsOpen(conversation) {
    if (conversation.status !== 'open') {
      throw new ConversationClosedError(conversation.status);
    }
  }

  static assertTagsValid(tags) {
    if (!Array.isArray(tags)) {
      throw new InvalidTagsError('Tags must be an array of strings');
    }
    if (tags.length > MAX_TAGS) {
      throw new InvalidTagsError(`Maximum ${MAX_TAGS} tags allowed per conversation`);
    }
    for (const tag of tags) {
      if (typeof tag !== 'string' || !tag.trim()) {
        throw new InvalidTagsError('Each tag must be a non-empty string');
      }
      if (tag.trim().length > MAX_TAG_LENGTH) {
        throw new InvalidTagsError(`Tag '${tag}' exceeds maximum length of ${MAX_TAG_LENGTH} characters`);
      }
    }
    const unique = new Set(tags.map((t) => t.trim().toLowerCase()));
    if (unique.size !== tags.length) {
      throw new InvalidTagsError('Duplicate tags are not allowed');
    }
  }

  static assertValidStatusTransition(from, to) {
    if (!VALID_STATUSES.has(to)) {
      throw new InvalidStatusTransitionError(from, to);
    }
    if (from === to) {
      throw new InvalidStatusTransitionError(from, to);
    }
    if (!ALLOWED_TRANSITIONS[from]?.has(to)) {
      throw new InvalidStatusTransitionError(from, to);
    }
  }

  incrementUnread() {
    this.unreadCount += 1;
    return this;
  }

  resetUnread() {
    this.unreadCount = 0;
    return this;
  }

  close() {
    this.status = 'closed';
    return this;
  }

  archive() {
    this.status = 'archived';
    return this;
  }

  reopen() {
    this.status = 'open';
    return this;
  }

  updateLastMessage(preview, at) {
    this.lastMessagePreview = preview ? preview.substring(0, 100) : null;
    this.lastMessageAt = at ?? new Date();
    return this;
  }
}
