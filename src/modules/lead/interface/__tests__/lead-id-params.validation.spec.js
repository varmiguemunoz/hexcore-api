import { describe, expect, it, vi } from 'vitest';
import { validate } from '../../../../shared/middlewares/validate.middleware.js';
import { createLeadRouter } from '../lead.routes.js';
import { leadValidations } from '../lead.validation.js';

function makeController() {
  return {
    searchExistingContacts: vi.fn(),
    getLeadSources: vi.fn(),
    getReferralSources: vi.fn(),
    createQuickReferralSource: vi.fn(),
    getLeads: vi.fn(),
    createLead: vi.fn(),
    updateLead: vi.fn(),
    deleteLead: vi.fn(),
    updateLeadStatus: vi.fn(),
    convertLeadToCase: vi.fn(),
    updatePatient: vi.fn(),
    getLeadHierarchyById: vi.fn(),
    updateIntake: vi.fn()
  };
}

async function collectLeadRoutes() {
  const routes = [];
  const fastify = {
    get: (path, options) => routes.push({ method: 'GET', path, ...options }),
    post: (path, options) => routes.push({ method: 'POST', path, ...options }),
    patch: (path, options) => routes.push({ method: 'PATCH', path, ...options }),
    delete: (path, options) => routes.push({ method: 'DELETE', path, ...options })
  };

  const router = createLeadRouter({
    controller: makeController(),
    validateAuth: async () => {},
    hasPermission: () => async () => {}
  });

  await router(fastify);

  return routes;
}

async function runPreHandlers(route, request) {
  for (const handler of route.preHandler) {
    await handler(request, {});
  }
}

describe('lead ID params validation', () => {
  it('coerces numeric lead path IDs to numbers', async () => {
    const request = { method: 'GET', params: { id: '3' }, query: {} };

    await validate(leadValidations.leadIdParams, 'params')(request, {});

    expect(request.params.id).toBe(3);
  });

  it.each(['abc', '0', '-1'])('rejects invalid lead path ID %s', async (id) => {
    const request = { method: 'GET', params: { id }, query: {} };

    await expect(validate(leadValidations.leadIdParams, 'params')(request, {})).rejects.toMatchObject({
      code: 'VALIDATION_ERROR'
    });
  });

  it('normalizes lead hierarchy route ID before the controller runs', async () => {
    const routes = await collectLeadRoutes();
    const route = routes.find((item) => item.method === 'GET' && item.path === '/:id/hierarchy');
    const request = { method: 'GET', params: { id: '3' }, query: {} };

    await runPreHandlers(route, request);

    expect(request.params.id).toBe(3);
  });

  it('applies params validation to all lead ID routes', async () => {
    const routes = await collectLeadRoutes();
    const requestBodiesByRoute = {
      'PATCH /:id': { firstName: 'John' },
      'DELETE /:id': undefined,
      'PATCH /:id/status': { status: 'contacted' },
      'POST /:id/convert': {},
      'PATCH /:id/patient': { firstName: 'John' },
      'GET /:id/hierarchy': undefined,
      'PATCH /:id/intake': { incidentDescription: 'Rear-end collision' }
    };

    for (const [routeKey, body] of Object.entries(requestBodiesByRoute)) {
      const [method, path] = routeKey.split(' ');
      const route = routes.find((item) => item.method === method && item.path === path);
      const request = { method, params: { id: '3' }, query: {}, body };

      await runPreHandlers(route, request);

      expect(request.params.id).toBe(3);
    }
  });
});
