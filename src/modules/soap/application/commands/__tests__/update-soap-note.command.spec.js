import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UpdateSoapNoteCommand } from '../update-soap-note.command.js';
import { SoapNoteNotFoundError, SoapNoteNotEditableError } from '../../../domain/soap.errors.js';

const fakeTx = {};
const fakeUnitOfWork = { run: (fn) => fn(fakeTx) };

function makeRepo(overrides = {}) {
  return {
    findSoapNoteById: vi.fn().mockResolvedValue({ id: 10, status: 'draft', version: 1 }),
    updateSoapNote: vi.fn().mockResolvedValue({ id: 10, status: 'draft' }),
    logActivity: vi.fn().mockResolvedValue({}),
    ...overrides
  };
}

describe('UpdateSoapNoteCommand', () => {
  const eventBus = { publish: vi.fn().mockResolvedValue(undefined) };

  beforeEach(() => vi.clearAllMocks());

  it('actualiza la nota, loguea actividad y publica evento', async () => {
    const repo = makeRepo();
    const cmd = new UpdateSoapNoteCommand({ soapRepo: repo, unitOfWork: fakeUnitOfWork, eventBus });

    await cmd.execute({ noteId: 10, caseId: 1, organizationId: 1, updatedBy: 5, subjective: { pain: 'yes' } });

    expect(repo.updateSoapNote).toHaveBeenCalledOnce();
    expect(repo.logActivity).toHaveBeenCalledOnce();
    expect(eventBus.publish).toHaveBeenCalledOnce();
  });

  it('solo incluye los campos definidos en el update', async () => {
    const repo = makeRepo();
    const cmd = new UpdateSoapNoteCommand({ soapRepo: repo, unitOfWork: fakeUnitOfWork, eventBus });

    await cmd.execute({ noteId: 10, caseId: 1, organizationId: 1, updatedBy: 5, subjective: { pain: 'yes' } });

    const updateData = repo.updateSoapNote.mock.calls[0][1];
    expect(updateData).toHaveProperty('subjective');
    expect(updateData).not.toHaveProperty('objective');
    expect(updateData).not.toHaveProperty('assessment');
  });

  it('lanza SoapNoteNotFoundError si la nota no existe', async () => {
    const repo = makeRepo({ findSoapNoteById: vi.fn().mockResolvedValue(null) });
    const cmd = new UpdateSoapNoteCommand({ soapRepo: repo, unitOfWork: fakeUnitOfWork, eventBus });

    await expect(cmd.execute({ noteId: 99, caseId: 1, organizationId: 1, updatedBy: 5 })).rejects.toThrow(
      SoapNoteNotFoundError
    );
    expect(repo.updateSoapNote).not.toHaveBeenCalled();
  });

  it('lanza SoapNoteNotEditableError si la nota está finalizada', async () => {
    const repo = makeRepo({ findSoapNoteById: vi.fn().mockResolvedValue({ id: 10, status: 'finalized' }) });
    const cmd = new UpdateSoapNoteCommand({ soapRepo: repo, unitOfWork: fakeUnitOfWork, eventBus });

    await expect(cmd.execute({ noteId: 10, caseId: 1, organizationId: 1, updatedBy: 5 })).rejects.toThrow(
      SoapNoteNotEditableError
    );
    expect(repo.updateSoapNote).not.toHaveBeenCalled();
  });
});
