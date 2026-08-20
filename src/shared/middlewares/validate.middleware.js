import { ValidationError } from '../errors/app.error.js';
import { toCleanText as normalizeJoiMessage } from '../utils/utils.js';

export const validate = (schema, source) => async (request, _reply) => {
  let data;
  let target;

  if (source === 'params') {
    data = request.params;
    target = 'params';
  } else if (source === 'query') {
    data = request.query;
    target = 'query';
  } else if (source === 'body') {
    data = request.body;
    target = 'body';
  } else if (request.method === 'GET') {
    data = { ...request.params, ...request.query };
    target = 'get';
  } else {
    data = request.body;
    target = 'body';
  }

  const { error, value } = schema.validate(data, {
    abortEarly: false,
    allowUnknown: false
  });

  if (error) {
    const errors = error.details.map((detail) => ({
      field: Array.isArray(detail.path) && detail.path.length > 0 ? detail.path.join('.') : 'payload',
      message: normalizeJoiMessage(detail.message)
    }));
    throw new ValidationError(errors);
  }

  if (target === 'params') {
    request.params = { ...request.params, ...value };
  } else if (target === 'query') {
    request.query = { ...request.query, ...value };
  } else if (target === 'get') {
    request.params = { ...request.params, ...value };
    request.query = { ...request.query, ...value };
  } else {
    request.body = value;
  }
};
