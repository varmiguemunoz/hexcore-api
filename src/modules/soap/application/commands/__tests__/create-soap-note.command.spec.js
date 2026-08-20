import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CreateSoapNoteCommand } from '../create-soap-note.command.js';
import { SoapCaseNotFoundError, SoapTemplateNotFoundError } from '../../../domain/soap.errors.js';

const fakeTx = {};
const fakeUnitOfWork = { run: (fn) => fn(fakeTx) };

function makeRepo(overrides = {}) {
  return {
    findCaseById: vi.fn().mockResolvedValue({ id: 1, patientId: 10, incidentDate: '2026-01-01', organizationId: 1 }),
    findTemplateByKey: vi.fn().mockResolvedValue({ id: 5, key: 'general', name: 'General' }),
    createSoapNote: vi.fn().mockResolvedValue({ id: 100, status: 'draft' }),
    logActivity: vi.fn().mockResolvedValue({}),
    ...overrides
  };
}

describe('CreateSoapNoteCommand', () => {
  const eventBus = { publish: vi.fn().mockResolvedValue(undefined) };

  beforeEach(() => vi.clearAllMocks());

  it('crea la nota, loguea actividad y publica evento', async () => {
    const repo = makeRepo();
    const cmd = new CreateSoapNoteCommand({ soapRepo: repo, unitOfWork: fakeUnitOfWork, eventBus });

    await cmd.execute({ caseId: 1, organizationId: 1, templateKey: 'general', createdBy: 5 });

    expect(repo.createSoapNote).toHaveBeenCalledOnce();
    expect(repo.logActivity).toHaveBeenCalledOnce();
    expect(eventBus.publish).toHaveBeenCalledOnce();
  });

  it('usa incidentDate del case como fallback cuando no se pasa accidentDate', async () => {
    const repo = makeRepo();
    const cmd = new CreateSoapNoteCommand({ soapRepo: repo, unitOfWork: fakeUnitOfWork, eventBus });

    await cmd.execute({ caseId: 1, organizationId: 1, templateKey: 'general', createdBy: 5 });

    const noteData = repo.createSoapNote.mock.calls[0][0];
    expect(noteData.accidentDate).toBe('2026-01-01');
  });

  it('respeta el accidentDate explícito si se pasa', async () => {
    const repo = makeRepo();
    const cmd = new CreateSoapNoteCommand({ soapRepo: repo, unitOfWork: fakeUnitOfWork, eventBus });

    await cmd.execute({
      caseId: 1,
      organizationId: 1,
      templateKey: 'general',
      createdBy: 5,
      accidentDate: '2025-06-15'
    });

    const noteData = repo.createSoapNote.mock.calls[0][0];
    expect(noteData.accidentDate).toBe('2025-06-15');
  });

  it('lanza SoapCaseNotFoundError si el case no existe', async () => {
    const repo = makeRepo({ findCaseById: vi.fn().mockResolvedValue(null) });
    const cmd = new CreateSoapNoteCommand({ soapRepo: repo, unitOfWork: fakeUnitOfWork, eventBus });

    await expect(cmd.execute({ caseId: 99, organizationId: 1, templateKey: 'general', createdBy: 5 })).rejects.toThrow(
      SoapCaseNotFoundError
    );
    expect(repo.createSoapNote).not.toHaveBeenCalled();
  });

  it('lanza SoapTemplateNotFoundError si el template no existe', async () => {
    const repo = makeRepo({ findTemplateByKey: vi.fn().mockResolvedValue(null) });
    const cmd = new CreateSoapNoteCommand({ soapRepo: repo, unitOfWork: fakeUnitOfWork, eventBus });

    await expect(cmd.execute({ caseId: 1, organizationId: 1, templateKey: 'unknown', createdBy: 5 })).rejects.toThrow(
      SoapTemplateNotFoundError
    );
    expect(repo.createSoapNote).not.toHaveBeenCalled();
  });
});
