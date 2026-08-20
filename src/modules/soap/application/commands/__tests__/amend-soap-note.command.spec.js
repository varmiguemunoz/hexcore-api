import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AmendSoapNoteCommand } from '../amend-soap-note.command.js';
import { SoapNoteNotFoundError, SoapNoteAmendNotAllowedError } from '../../../domain/soap.errors.js';

const fakeTx = {};
const fakeUnitOfWork = { run: (fn) => fn(fakeTx) };

const fakeNote = {
  id: 10,
  status: 'finalized',
  version: 2,
  subjective: { pain: 'yes' },
  objective: null,
  assessment: null,
  plan: null,
  accidentDate: '2026-01-01',
  painScale: 7,
  bodyParts: null,
  signedByUserId: 5,
  signedAt: new Date('2026-05-01'),
  pdfCaseFileId: null
};

function makeRepo(overrides = {}) {
  return {
    findSoapNoteById: vi.fn().mockResolvedValue(fakeNote),
    createSoapNoteVersion: vi.fn().mockResolvedValue({ id: 1 }),
    updateSoapNote: vi.fn().mockResolvedValue({ id: 10, status: 'draft', version: 3 }),
    logActivity: vi.fn().mockResolvedValue({}),
    ...overrides
  };
}

describe('AmendSoapNoteCommand', () => {
  const eventBus = { publish: vi.fn().mockResolvedValue(undefined) };

  beforeEach(() => vi.clearAllMocks());

  it('crea un snapshot de versión antes de volver a draft', async () => {
    const repo = makeRepo();
    const cmd = new AmendSoapNoteCommand({ soapRepo: repo, unitOfWork: fakeUnitOfWork, eventBus });

    await cmd.execute({ noteId: 10, caseId: 1, organizationId: 1, userId: 5, reason: 'Corrección' });

    expect(repo.createSoapNoteVersion).toHaveBeenCalledOnce();
    const versionData = repo.createSoapNoteVersion.mock.calls[0][0];
    expect(versionData.soapNoteId).toBe(10);
    expect(versionData.version).toBe(2);
    expect(versionData.snapshot).toHaveProperty('status', 'finalized');
    expect(versionData.amendedBy).toBe(5);
    expect(versionData.reason).toBe('Corrección');
  });

  it('incrementa la versión y resetea el status a draft', async () => {
    const repo = makeRepo();
    const cmd = new AmendSoapNoteCommand({ soapRepo: repo, unitOfWork: fakeUnitOfWork, eventBus });

    await cmd.execute({ noteId: 10, caseId: 1, organizationId: 1, userId: 5 });

    const updateData = repo.updateSoapNote.mock.calls[0][1];
    expect(updateData.status).toBe('draft');
    expect(updateData.version).toBe(3);
    expect(updateData.signedByUserId).toBeNull();
    expect(updateData.signedAt).toBeNull();
  });

  it('loguea actividad y publica evento', async () => {
    const repo = makeRepo();
    const cmd = new AmendSoapNoteCommand({ soapRepo: repo, unitOfWork: fakeUnitOfWork, eventBus });

    await cmd.execute({ noteId: 10, caseId: 1, organizationId: 1, userId: 5 });

    expect(repo.logActivity).toHaveBeenCalledOnce();
    expect(eventBus.publish).toHaveBeenCalledOnce();
  });

  it('lanza SoapNoteNotFoundError si la nota no existe', async () => {
    const repo = makeRepo({ findSoapNoteById: vi.fn().mockResolvedValue(null) });
    const cmd = new AmendSoapNoteCommand({ soapRepo: repo, unitOfWork: fakeUnitOfWork, eventBus });

    await expect(cmd.execute({ noteId: 99, caseId: 1, organizationId: 1, userId: 5 })).rejects.toThrow(
      SoapNoteNotFoundError
    );
    expect(repo.createSoapNoteVersion).not.toHaveBeenCalled();
  });

  it('lanza SoapNoteAmendNotAllowedError si la nota es draft', async () => {
    const repo = makeRepo({ findSoapNoteById: vi.fn().mockResolvedValue({ ...fakeNote, status: 'draft' }) });
    const cmd = new AmendSoapNoteCommand({ soapRepo: repo, unitOfWork: fakeUnitOfWork, eventBus });

    await expect(cmd.execute({ noteId: 10, caseId: 1, organizationId: 1, userId: 5 })).rejects.toThrow(
      SoapNoteAmendNotAllowedError
    );
    expect(repo.createSoapNoteVersion).not.toHaveBeenCalled();
  });
});
