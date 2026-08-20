export function createPauboxWebhookRouter({ controller, validatePauboxWebhookSecret }) {
  return async function pauboxWebhookRoutes(fastify) {
    fastify.post('/webhooks/paubox/:secret', {
      preHandler: validatePauboxWebhookSecret,
      handler: controller.handleWebhook
    });
  };
}
