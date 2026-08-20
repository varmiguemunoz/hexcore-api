import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FinalizeSoapNoteCommand } from '../finalize-soap-note.command.js';
import { SoapNoteNotFoundError, SoapNoteNotEditableError } from '../../../domain/soap.errors.js';

const fakeTx = {};
const fakeUnitOfWork = { run: (fn) => fn(fakeTx) };

function makeRepo(overrides = {}) {
  return {
    findSoapNoteById: vi.fn().mockResolvedValue({ id: 10, status: 'draft', version: 1 }),
    updateSoapNote: vi.fn().mockResolvedValue({ id: 10, status: 'finalized' }),
    logActivity: vi.fn().mockResolvedValue({}),
    ...overrides
  };
}

describe('FinalizeSoapNoteCommand', () => {
  const eventBus = { publish: vi.fn().mockResolvedValue(undefined) };

  beforeEach(() => vi.clearAllMocks());

  it('finaliza la nota con status finalized, signedByUserId y signedAt', async () => {
    const repo = makeRepo();
    const cmd = new FinalizeSoapNoteCommand({ soapRepo: repo, unitOfWork: fakeUnitOfWork, eventBus });

    await cmd.execute({ noteId: 10, caseId: 1, organizationId: 1, userId: 5 });

    const updateData = repo.updateSoapNote.mock.calls[0][1];
    expect(updateData.status).toBe('finalized');
    expect(updateData.signedByUserId).toBe(5);
    expect(updateData.signedAt).toBeInstanceOf(Date);
  });

  it('loguea actividad y publica evento', async () => {
    const repo = makeRepo();
    const cmd = new FinalizeSoapNoteCommand({ soapRepo: repo, unitOfWork: fakeUnitOfWork, eventBus });

    await cmd.execute({ noteId: 10, caseId: 1, organizationId: 1, userId: 5 });

    expect(repo.logActivity).toHaveBeenCalledOnce();
    expect(eventBus.publish).toHaveBeenCalledOnce();
  });

  it('lanza SoapNoteNotFoundError si la nota no existe', async () => {
    const repo = makeRepo({ findSoapNoteById: vi.fn().mockResolvedValue(null) });
    const cmd = new FinalizeSoapNoteCommand({ soapRepo: repo, unitOfWork: fakeUnitOfWork, eventBus });

    await expect(cmd.execute({ noteId: 99, caseId: 1, organizationId: 1, userId: 5 })).rejects.toThrow(
      SoapNoteNotFoundError
    );
    expect(repo.updateSoapNote).not.toHaveBeenCalled();
  });

  it('lanza SoapNoteNotEditableError si la nota ya está finalizada', async () => {
    const repo = makeRepo({ findSoapNoteById: vi.fn().mockResolvedValue({ id: 10, status: 'finalized' }) });
    const cmd = new FinalizeSoapNoteCommand({ soapRepo: repo, unitOfWork: fakeUnitOfWork, eventBus });

    await expect(cmd.execute({ noteId: 10, caseId: 1, organizationId: 1, userId: 5 })).rejects.toThrow(
      SoapNoteNotEditableError
    );
    expect(repo.updateSoapNote).not.toHaveBeenCalled();
  });
});
