import { describe, expect, it, vi } from 'vitest';
import { GetSoapTemplatesQuery } from '../get-soap-templates.query.js';

describe('GetSoapTemplatesQuery', () => {
  it('retorna todos los templates activos', async () => {
    const templates = [
      { id: 1, key: 'general', name: 'General' },
      { id: 2, key: 'ortho', name: 'Ortho' }
    ];
    const repo = { findAllTemplates: vi.fn().mockResolvedValue(templates) };
    const query = new GetSoapTemplatesQuery({ soapRepo: repo });

    const result = await query.execute();

    expect(result).toEqual(templates);
    expect(repo.findAllTemplates).toHaveBeenCalledOnce();
  });
});
