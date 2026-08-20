import pbMail from 'paubox-node';
import { logger } from '../../logging/logger.js';
import { getOrdersCredentials, getNotificationsCredentials } from './secrets.client.js';

const { emailService, message } = pbMail;

const pauboxLogger = logger.child({ module: 'paubox-client' });

let _ordersService = null;
let _notificationsService = null;

async function getOrdersService() {
  if (!_ordersService) {
    const { apiKey, username } = await getOrdersCredentials();
    _ordersService = emailService({ apiUsername: username, apiKey });
  }
  return _ordersService;
}

async function getNotificationsService() {
  if (!_notificationsService) {
    const { apiKey, username } = await getNotificationsCredentials();
    _notificationsService = emailService({ apiUsername: username, apiKey });
  }
  return _notificationsService;
}

export async function sendOrderEmail({ from, replyTo, to, subject, html, text, attachments }) {
  if (!from || !to || !subject || !html) {
    pauboxLogger.warn('Missing required fields — order email not sent');
    return;
  }

  const service = await getOrdersService();
  const msg = message({
    from,
    to: Array.isArray(to) ? to : [to],
    subject,
    html_content: html,
    text_content: text,
    reply_to: replyTo,
    attachments
  });

  const response = await service.sendMessage(msg);

  pauboxLogger.info('Order email sent', {
    operation: 'paubox.send-order-email',
    sourceTrackingId: response?.sourceTrackingId
  });

  return response;
}

export async function getOrderEmailDisposition(sourceTrackingId) {
  const service = await getOrdersService();
  return service.getEmailDisposition(sourceTrackingId);
}

export async function getNotificationEmailDisposition(sourceTrackingId) {
  const service = await getNotificationsService();
  return service.getEmailDisposition(sourceTrackingId);
}

export async function sendNotificationEmail({ from, replyTo, to, subject, html, text }) {
  if (!from || !to || !subject || !html) {
    pauboxLogger.warn('Missing required fields — notification email not sent');
    return;
  }

  const service = await getNotificationsService();
  const msg = message({
    from,
    to: Array.isArray(to) ? to : [to],
    subject,
    html_content: html,
    text_content: text,
    reply_to: replyTo,
    allowNonTLS: true
  });

  const response = await service.sendMessage(msg);

  pauboxLogger.info('Notification email sent', {
    operation: 'paubox.send-notification-email',
    sourceTrackingId: response?.sourceTrackingId
  });

  return response;
}
