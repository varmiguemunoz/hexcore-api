import { describe, expect, it, vi } from 'vitest';
import { GetSoapNoteCommand } from '../get-soap-note.command.js';
import { SoapNoteNotFoundError } from '../../../domain/soap.errors.js';

function makeRepo(overrides = {}) {
  return {
    findSoapNoteById: vi.fn().mockResolvedValue({ id: 10, status: 'draft' }),
    logActivity: vi.fn().mockResolvedValue({}),
    ...overrides
  };
}

describe('GetSoapNoteCommand', () => {
  it('retorna la nota y loguea actividad', async () => {
    const repo = makeRepo();
    const cmd = new GetSoapNoteCommand({ soapRepo: repo });

    const result = await cmd.execute({ noteId: 10, caseId: 1, organizationId: 1, userId: 5 });

    expect(result).toMatchObject({ id: 10, status: 'draft' });
    expect(repo.logActivity).toHaveBeenCalledOnce();
  });

  it('lanza SoapNoteNotFoundError si la nota no existe', async () => {
    const repo = makeRepo({ findSoapNoteById: vi.fn().mockResolvedValue(null) });
    const cmd = new GetSoapNoteCommand({ soapRepo: repo });

    await expect(cmd.execute({ noteId: 99, caseId: 1, organizationId: 1, userId: 5 })).rejects.toThrow(
      SoapNoteNotFoundError
    );
    expect(repo.logActivity).not.toHaveBeenCalled();
  });
});
