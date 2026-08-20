import { describe, it, expect } from 'vitest';
import { SOFT_DELETE_MODELS } from '../soft-delete-models.js';
import { softDeleteExtension } from '../soft-delete.extension.js';

// ---------------------------------------------------------------------------
// Minimal test harness
//
// Prisma.defineExtension returns an opaque extension descriptor — we can't
// call it directly. Instead we extract the core injection logic into a helper
// and test it in isolation, then smoke-test the extension descriptor itself.
// ---------------------------------------------------------------------------

/**
 * Simulate what the $extends runtime does for a single operation:
 * call the $allOperations handler and return the args that were passed
 * to `query(args)`.
 */
function runHook({ model, operation, inputArgs }) {
  let capturedArgs;

  const fakeQuery = (args) => {
    capturedArgs = args;
    return Promise.resolve(args);
  };

  // Pull the handler directly off the extension definition
  const handler = softDeleteExtension.query.$allModels.$allOperations;

  return handler({ model, operation, args: inputArgs, query: fakeQuery }).then(() => capturedArgs);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const softDeleteModel = 'User'; // in SOFT_DELETE_MODELS
const plainModel = 'AuditLog'; // not in SOFT_DELETE_MODELS (no deletedAt)

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('softDeleteExtension — auto-injection', () => {
  it('injects deletedAt: null when where is absent on a soft-delete model', async () => {
    const result = await runHook({
      model: softDeleteModel,
      operation: 'findMany',
      inputArgs: {}
    });

    expect(result.where).toEqual({ deletedAt: null });
  });

  it('injects deletedAt: null into an existing where clause', async () => {
    const result = await runHook({
      model: softDeleteModel,
      operation: 'findMany',
      inputArgs: { where: { organizationId: 42 } }
    });

    expect(result.where).toEqual({ organizationId: 42, deletedAt: null });
  });

  it('does NOT inject on a model that is not in SOFT_DELETE_MODELS', async () => {
    const result = await runHook({
      model: plainModel,
      operation: 'findMany',
      inputArgs: { where: { id: 1 } }
    });

    expect(result.where).toEqual({ id: 1 });
    expect(result.where).not.toHaveProperty('deletedAt');
  });
});

describe('softDeleteExtension — opt-out', () => {
  it('does NOT re-inject when deletedAt: null is already explicit (idempotent)', async () => {
    const result = await runHook({
      model: softDeleteModel,
      operation: 'findMany',
      inputArgs: { where: { deletedAt: null } }
    });

    // Still null — no double-wrap or mutation
    expect(result.where.deletedAt).toBeNull();
    // Confirm it's the same shallow object structure (not wrapped)
    expect(Object.keys(result.where)).toEqual(['deletedAt']);
  });

  it('passes through { deletedAt: { not: null } } unchanged (admin/restore flow)', async () => {
    const result = await runHook({
      model: softDeleteModel,
      operation: 'findMany',
      inputArgs: { where: { deletedAt: { not: null } } }
    });

    expect(result.where.deletedAt).toEqual({ not: null });
  });

  it('passes through an explicit deletedAt Date value unchanged (soft-delete write helpers)', async () => {
    const deletedAt = new Date('2024-01-01T00:00:00Z');
    const result = await runHook({
      model: softDeleteModel,
      operation: 'updateMany',
      inputArgs: { where: { id: 1, deletedAt } }
    });

    expect(result.where.deletedAt).toBe(deletedAt);
  });
});

describe('softDeleteExtension — intercepted operations', () => {
  const ops = ['findMany', 'findFirst', 'count', 'updateMany'];

  ops.forEach((operation) => {
    it(`injects on ${operation}`, async () => {
      const result = await runHook({
        model: softDeleteModel,
        operation,
        inputArgs: { where: { id: 5 } }
      });

      expect(result.where.deletedAt).toBeNull();
    });
  });

  it('does NOT inject on findUnique (Prisma validates unique-index fields only)', async () => {
    const result = await runHook({
      model: softDeleteModel,
      operation: 'findUnique',
      inputArgs: { where: { id: 1 } }
    });

    // findUnique is not in INTERCEPTED_OPERATIONS — where must be untouched
    expect(result.where).toEqual({ id: 1 });
    expect(result.where).not.toHaveProperty('deletedAt');
  });
});

describe('softDeleteExtension — model registry', () => {
  it('contains all expected soft-delete models', () => {
    const expected = [
      'User',
      'Organization',
      'Permission',
      'Role',
      'Patient',
      'Partner',
      'Clinic',
      'SchClinicLocation',
      'SchProvider',
      'SchAppointmentType',
      'OrganizationAccount',
      'PartnerContactRole',
      'PartnerContact',
      'Lead',
      'Appointment',
      'CaseTreatment',
      'CaseSequence',
      'Task',
      'CaseTreatmentDiagnosis',
      'CaseFile'
    ];

    expected.forEach((model) => {
      expect(SOFT_DELETE_MODELS.has(model)).toBe(true);
    });
  });

  it('has exactly 20 entries', () => {
    expect(SOFT_DELETE_MODELS.size).toBe(20);
  });
});
