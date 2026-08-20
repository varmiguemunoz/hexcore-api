import { logger, safeError } from '../infrastructure/logging/logger.js';

const eventBusLogger = logger.child({ module: 'event-bus' });

class EventBus {
  constructor() {
    this._handlers = new Map();
  }

  subscribe(eventName, handler) {
    if (!this._handlers.has(eventName)) {
      this._handlers.set(eventName, []);
    }
    this._handlers.get(eventName).push(handler);
  }

  async publish(event) {
    const handlers = this._handlers.get(event.name) ?? [];
    const results = await Promise.allSettled(handlers.map((h) => h(event.payload)));
    for (const result of results) {
      if (result.status === 'rejected') {
        eventBusLogger.error('Event handler failed', {
          operation: 'event-bus.error',
          event: event.name,
          error: safeError(result.reason)
        });
      }
    }
  }
}

export const eventBus = new EventBus();
