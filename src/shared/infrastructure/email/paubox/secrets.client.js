import { ENV } from '../../config/env.js';

export function getOrdersCredentials() {
  return { apiKey: ENV.PAUBOX_ORDERS_API_KEY, username: ENV.PAUBOX_ORDERS_USERNAME };
}

export function getNotificationsCredentials() {
  return { apiKey: ENV.PAUBOX_NOTIFICATIONS_API_KEY, username: ENV.PAUBOX_NOTIFICATIONS_USERNAME };
}

export function getWebhookSecret() {
  return ENV.PAUBOX_WEBHOOK_SECRET;
}
