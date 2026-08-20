import twilio from 'twilio';
import { ENV } from '../../../shared/infrastructure/config/env.js';
import { logger } from '../../../shared/infrastructure/logging/logger.js';

const adapterLogger = logger.child({ module: 'twilio-inbound-adapter' });

export function createTwilioInboundPlugin({
  smsInboundProducer,
  smsStatusCallbackProducer,
  callStatusProducer
}) {
  if (ENV.TWILIO_VALIDATE_SIGNATURE && !ENV.TWILIO_AUTH_TOKEN) {
    throw new Error('TWILIO_AUTH_TOKEN must be set when TWILIO_VALIDATE_SIGNATURE is enabled');
  }
  if (!smsInboundProducer) {
    throw new Error('createTwilioInboundPlugin: smsInboundProducer is required');
  }
  if (!smsStatusCallbackProducer) {
    throw new Error('createTwilioInboundPlugin: smsStatusCallbackProducer is required');
  }
  if (!callStatusProducer) {
    throw new Error('createTwilioInboundPlugin: callStatusProducer is required');
  }

  return async function twilioInboundRoutes(fastify) {
    if (!fastify.hasContentTypeParser('application/x-www-form-urlencoded')) {
      fastify.addContentTypeParser(
        'application/x-www-form-urlencoded',
        { parseAs: 'string' },
        fastify.defaultTextParser
      );
    }

    fastify.post('/webhooks/sms/:organizationId', async (request, reply) => {
      const organizationId = parseInt(request.params.organizationId, 10);

      if (!organizationId || isNaN(organizationId)) {
        return reply.status(400).send('Bad Request');
      }

      const webhookUrl = `${ENV.APP_BASE_URL}/api/v1/communications/webhooks/sms/${organizationId}`;
      const signature = request.headers['x-twilio-signature'];

      if (ENV.TWILIO_VALIDATE_SIGNATURE && ENV.TWILIO_AUTH_TOKEN) {
        const isValid = twilio.validateRequest(ENV.TWILIO_AUTH_TOKEN, signature, webhookUrl, request.body);
        if (!isValid) {
          adapterLogger.warn('Invalid Twilio webhook signature', { url: webhookUrl, organizationId });
          return reply.status(403).send('Forbidden');
        }
      }

      const {
        From: from,
        To: to,
        Body: body,
        MessageSid: twilioMessageSid,
        NumMedia: numMedia
      } = request.body;

      const numMediaCount = Math.max(0, parseInt(numMedia, 10) || 0);
      const mediaUrls = [];
      const mediaContentTypes = [];
      for (let i = 0; i < numMediaCount; i++) {
        mediaUrls.push(request.body[`MediaUrl${i}`] ?? null);
        mediaContentTypes.push(request.body[`MediaContentType${i}`] ?? null);
      }

      adapterLogger.info('Inbound SMS received', {
        operation: 'twilio.inbound',
        from,
        to,
        twilioMessageSid,
        organizationId,
        numMedia: numMediaCount
      });

      try {
        await smsInboundProducer.add({
          organizationId,
          from,
          to,
          body,
          twilioMessageSid,
          numMedia: numMediaCount,
          mediaUrls,
          mediaContentTypes
        });
      } catch (err) {
        adapterLogger.error('Failed to enqueue inbound SMS — dead-letter', {
          operation: 'twilio.inbound.enqueue_failed',
          dead_letter: true,
          organizationId,
          twilioMessageSid,
          error: err.message
        });
      }

      reply.header('Content-Type', 'text/xml');
      return reply.send('<Response/>');
    });

    fastify.post('/webhooks/sms/status/:organizationId', async (request, reply) => {
      const organizationId = parseInt(request.params.organizationId, 10);

      if (!organizationId || isNaN(organizationId)) {
        return reply.status(400).send('Bad Request');
      }

      const webhookUrl = `${ENV.APP_BASE_URL}/api/v1/communications/webhooks/sms/status/${organizationId}`;
      const signature = request.headers['x-twilio-signature'];

      if (ENV.TWILIO_VALIDATE_SIGNATURE && ENV.TWILIO_AUTH_TOKEN) {
        const isValid = twilio.validateRequest(ENV.TWILIO_AUTH_TOKEN, signature, webhookUrl, request.body);
        if (!isValid) {
          adapterLogger.warn('Invalid Twilio status callback signature', { url: webhookUrl, organizationId });
          return reply.status(403).send('Forbidden');
        }
      }

      const {
        MessageSid: twilioMessageSid,
        MessageStatus: messageStatus,
        ErrorCode: errorCode,
        ErrorMessage: errorMessage
      } = request.body;

      adapterLogger.info('SMS status callback received', {
        operation: 'twilio.status-callback',
        twilioMessageSid,
        messageStatus,
        errorCode,
        organizationId
      });

      try {
        await smsStatusCallbackProducer.add({
          organizationId,
          twilioMessageSid,
          messageStatus,
          errorCode,
          errorMessage
        });
      } catch (err) {
        adapterLogger.error('Failed to enqueue SMS status callback — dead-letter', {
          operation: 'twilio.status-callback.enqueue_failed',
          dead_letter: true,
          organizationId,
          twilioMessageSid,
          error: err.message
        });
      }

      return reply.status(200).send('OK');
    });

    fastify.post('/webhooks/call-status/:organizationId', async (request, reply) => {
      const organizationId = parseInt(request.params.organizationId, 10);

      if (!organizationId || isNaN(organizationId)) {
        return reply.status(400).send('Bad Request');
      }

      const webhookUrl = `${ENV.APP_BASE_URL}/api/v1/communications/webhooks/call-status/${organizationId}`;
      const signature = request.headers['x-twilio-signature'];

      if (ENV.TWILIO_VALIDATE_SIGNATURE && ENV.TWILIO_AUTH_TOKEN) {
        const isValid = twilio.validateRequest(ENV.TWILIO_AUTH_TOKEN, signature, webhookUrl, request.body);
        if (!isValid) {
          adapterLogger.warn('Invalid Twilio call-status signature', { url: webhookUrl, organizationId });
          return reply.status(403).send('Forbidden');
        }
      }

      const {
        CallSid: callSid,
        CallStatus: callStatus,
        ErrorCode: errorCode,
        ErrorMessage: errorMessage
      } = request.body;

      adapterLogger.info('Call status callback received', {
        operation: 'twilio.call-status-callback',
        callSid,
        callStatus,
        organizationId
      });

      try {
        await callStatusProducer.add({
          organizationId,
          callSid,
          callStatus,
          errorCode,
          errorMessage
        });
      } catch (err) {
        adapterLogger.error('Failed to enqueue call status callback — dead-letter', {
          operation: 'twilio.call-status-callback.enqueue_failed',
          dead_letter: true,
          organizationId,
          callSid,
          error: err.message
        });
      }

      return reply.status(200).send('OK');
    });
  };
}
