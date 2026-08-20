import { InvalidWalkinStateTransitionError, WalkinTerminalStateError } from './walkin.errors.js';

export const WalkinStatus = Object.freeze({
  WAITING: 'waiting',
  IN_SERVICE: 'in_service',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  NO_SHOW: 'no_show'
});

const TERMINAL_STATES = new Set([WalkinStatus.COMPLETED, WalkinStatus.CANCELLED, WalkinStatus.NO_SHOW]);

const ALLOWED_TRANSITIONS = {
  [WalkinStatus.WAITING]: new Set([WalkinStatus.IN_SERVICE, WalkinStatus.CANCELLED, WalkinStatus.NO_SHOW]),
  [WalkinStatus.IN_SERVICE]: new Set([WalkinStatus.COMPLETED, WalkinStatus.CANCELLED, WalkinStatus.NO_SHOW]),
  [WalkinStatus.COMPLETED]: new Set(),
  [WalkinStatus.CANCELLED]: new Set(),
  [WalkinStatus.NO_SHOW]: new Set()
};

export const WalkinEntity = {
  isTerminal(status) {
    return TERMINAL_STATES.has(status);
  },

  assertTransition(fromStatus, toStatus) {
    if (TERMINAL_STATES.has(fromStatus)) {
      throw new WalkinTerminalStateError();
    }
    const allowed = ALLOWED_TRANSITIONS[fromStatus];
    if (!allowed || !allowed.has(toStatus)) {
      throw new InvalidWalkinStateTransitionError(fromStatus, toStatus);
    }
  },

  normalizeGuestInput({ firstName, lastName, phone }) {
    const out = {};
    if (typeof firstName === 'string') out.guestFirstName = firstName.trim().replace(/\s+/g, ' ');
    if (typeof lastName === 'string') out.guestLastName = lastName.trim().replace(/\s+/g, ' ');
    if (typeof phone === 'string') out.guestPhone = phone.trim().replace(/[^\d+]/g, '');
    return out;
  }
};
