import { UnauthorizedError } from '../../../shared/errors/app.error.js';
import { getWebhookSecret } from '../../../shared/infrastructure/email/paubox/secrets.client.js';

export function createValidatePauboxWebhookSecret() {
  return async (request) => {
    const { secret } = request.params;
    const expectedSecret = await getWebhookSecret();

    if (!expectedSecret || secret !== expectedSecret) {
      throw new UnauthorizedError('Invalid Paubox webhook secret');
    }
  };
}
