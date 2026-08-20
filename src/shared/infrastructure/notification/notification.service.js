import { notificationHandlerRegistry } from './notification-handler.registry.js';
import { logger } from '../logging/logger.js';

const dispatcherLogger = logger.child({ module: 'notification-dispatcher' });

class NotificationDispatcher {
  #channels = [];

  addChannel(channel) {
    this.#channels.push(channel);
    return this;
  }

  registerOn(eventBus) {
    for (const eventName of Object.keys(notificationHandlerRegistry)) {
      eventBus.subscribe(eventName, (payload) => this.#dispatch(eventName, payload));
    }
    dispatcherLogger.info(
      `[NotificationDispatcher] Subscribed to ${Object.keys(notificationHandlerRegistry).length} events across ${this.#channels.length} channels`
    );
  }

  async #dispatch(eventName, payload) {
    const handlerFn = notificationHandlerRegistry[eventName];
    if (!handlerFn || !payload?.organizationId) return;

    const notifConfig = handlerFn(payload);
    const allowed = new Set(notifConfig.activeChannels ?? ['inApp']);

    const activeChannels = this.#channels.filter((ch) => allowed.has(ch.constructor.channelName));

    const results = await Promise.allSettled(activeChannels.map((ch) => ch.send(notifConfig, eventName)));

    for (const result of results) {
      if (result.status === 'rejected') {
        dispatcherLogger.error('Notification channel failed', {
          operation: 'notification-dispatcher.error',
          event: eventName,
          error: result.reason?.message ?? String(result.reason)
        });
      }
    }
  }
}

export function createNotificationDispatcher() {
  return new NotificationDispatcher();
}
