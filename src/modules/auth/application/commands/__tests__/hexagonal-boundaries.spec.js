import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const commandsDir = path.resolve(__dirname, '..');

const filesToCheck = [
  'login.command.js',
  'forgot-password.command.js',
  'reset-password.command.js',
  'refresh-session.command.js',
  'send-token.command.js',
  'verify-token.command.js',
  'accept-invite.command.js',
  'resend-verification-code.command.js',
  'resend-forgot-password-code.command.js',
  'verify-session.command.js'
];

describe('Auth application hexagonal boundaries', () => {
  it('does not import cognito infrastructure adapters directly from application commands', () => {
    for (const file of filesToCheck) {
      const content = fs.readFileSync(path.join(commandsDir, file), 'utf8');
      expect(content).not.toContain('../../infrastructure/cognito.adapter.js');
    }
  });

  it('does not access repository sequelize models directly from verify-session command', () => {
    const content = fs.readFileSync(path.join(commandsDir, 'verify-session.command.js'), 'utf8');
    expect(content).not.toContain('OrganizationModel');
    expect(content).not.toMatch(/\.\w+Model\./);
  });
});
