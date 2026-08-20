import { describe, expect, it, vi } from 'vitest';
import { ListSoapNotesCommand } from '../list-soap-notes.command.js';

function makeRepo(overrides = {}) {
  return {
    findSoapNotes: vi.fn().mockResolvedValue({ count: 2, rows: [{ id: 1 }, { id: 2 }] }),
    ...overrides
  };
}

describe('ListSoapNotesCommand', () => {
  it('devuelve el resultado paginado del repositorio', async () => {
    const repo = makeRepo();
    const cmd = new ListSoapNotesCommand({ soapRepo: repo });

    const result = await cmd.execute({ caseId: 1, organizationId: 1, page: '1', limit: '10' });

    expect(result).toEqual({ count: 2, rows: [{ id: 1 }, { id: 2 }] });
    expect(repo.findSoapNotes).toHaveBeenCalledWith(
      expect.objectContaining({ caseId: 1, organizationId: 1, page: 1, limit: 10 })
    );
  });

  it('normaliza page y limit a enteros', async () => {
    const repo = makeRepo();
    const cmd = new ListSoapNotesCommand({ soapRepo: repo });

    await cmd.execute({ organizationId: 1, page: '2', limit: '5' });

    const args = repo.findSoapNotes.mock.calls[0][0];
    expect(args.page).toBe(2);
    expect(args.limit).toBe(5);
  });

  it('usa page=1 y limit=10 por defecto si no se pasan', async () => {
    const repo = makeRepo();
    const cmd = new ListSoapNotesCommand({ soapRepo: repo });

    await cmd.execute({ organizationId: 1 });

    const args = repo.findSoapNotes.mock.calls[0][0];
    expect(args.page).toBe(1);
    expect(args.limit).toBe(10);
  });
});
