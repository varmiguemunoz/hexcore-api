import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const commonModulePath = path.resolve(__dirname, '../../../common.module.js');

describe('Common module architectural boundaries', () => {
  it('does not import cross-module repositories directly for uploads and read-side queries', () => {
    const content = fs.readFileSync(commonModulePath, 'utf8');

    expect(content).not.toContain('../lead/infrastructure/lead.repository.js');
    expect(content).not.toContain('../case/infrastructure/case.repository.js');
    expect(content).not.toContain('../case/infrastructure/case-activity.repository.js');
    expect(content).not.toContain('../partner/infrastructure/partner.repository.js');
    expect(content).not.toContain('../clinic/infrastructure/clinic.repository.js');
  });
});
