import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockSend = vi.hoisted(() => vi.fn());

vi.mock('@aws-sdk/client-cognito-identity-provider', () => ({
  CognitoIdentityProviderClient: class {
    send = mockSend;
  },
  ListUsersCommand: class ListUsersCommand {
    constructor(public readonly input: Record<string, unknown>) {}
  },
  AdminDeleteUserCommand: class AdminDeleteUserCommand {
    constructor(public readonly input: Record<string, unknown>) {}
  },
  AdminSetUserPasswordCommand: class AdminSetUserPasswordCommand {
    constructor(public readonly input: Record<string, unknown>) {}
  },
  InitiateAuthCommand: class InitiateAuthCommand {
    constructor(public readonly input: Record<string, unknown>) {}
  },
  ChangePasswordCommand: class ChangePasswordCommand {
    constructor(public readonly input: Record<string, unknown>) {}
  },
  SignUpCommand: class SignUpCommand {
    constructor(public readonly input: Record<string, unknown>) {}
  },
  ConfirmSignUpCommand: class ConfirmSignUpCommand {
    constructor(public readonly input: Record<string, unknown>) {}
  },
  ForgotPasswordCommand: class ForgotPasswordCommand {
    constructor(public readonly input: Record<string, unknown>) {}
  },
  ConfirmForgotPasswordCommand: class ConfirmForgotPasswordCommand {
    constructor(public readonly input: Record<string, unknown>) {}
  },
  ResendConfirmationCodeCommand: class ResendConfirmationCodeCommand {
    constructor(public readonly input: Record<string, unknown>) {}
  },
  RevokeTokenCommand: class RevokeTokenCommand {
    constructor(public readonly input: Record<string, unknown>) {}
  }
}));

vi.mock('aws-jwt-verify', () => ({
  CognitoJwtVerifier: {
    create: vi.fn(() => ({ verify: vi.fn() }))
  }
}));

import { deleteUnverifiedUserByEmail, deleteUnverifiedUserBySub, findUserByEmail } from '../cognito.adapter.js';

function expectedFilter(attribute: string, rawValue: string) {
  const escaped = rawValue.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return `${attribute} = "${escaped}"`;
}

describe('cognito.adapter filter escaping', () => {
  beforeEach(() => {
    mockSend.mockReset();
    mockSend.mockResolvedValue({ Users: [] });
  });

  it('escapes dangerous characters in deleteUnverifiedUserByEmail filter', async () => {
    const rawEmail = 'bad"\\value@example.com';
    await deleteUnverifiedUserByEmail(rawEmail);

    expect(mockSend).toHaveBeenCalledWith(
      expect.objectContaining({
        input: expect.objectContaining({
          Filter: expectedFilter('email', rawEmail.toLowerCase()),
          Limit: 1
        })
      })
    );
  });

  it('escapes dangerous characters in deleteUnverifiedUserBySub filter', async () => {
    const rawSub = 'sub"\\value';
    await deleteUnverifiedUserBySub(rawSub);

    expect(mockSend).toHaveBeenCalledWith(
      expect.objectContaining({
        input: expect.objectContaining({
          Filter: expectedFilter('sub', rawSub),
          Limit: 1
        })
      })
    );
  });

  it('escapes dangerous characters in findUserByEmail filter after normalization', async () => {
    const rawEmail = ' BAD"\\VALUE@EXAMPLE.COM ';
    const normalizedEmail = rawEmail.trim().toLowerCase();

    mockSend.mockResolvedValue({
      Users: [
        {
          Username: 'username',
          UserStatus: 'CONFIRMED',
          Enabled: true,
          Attributes: [
            { Name: 'sub', Value: 'sub-id' },
            { Name: 'email', Value: normalizedEmail },
            { Name: 'email_verified', Value: 'true' }
          ]
        }
      ]
    });

    await findUserByEmail(rawEmail);

    expect(mockSend).toHaveBeenCalledWith(
      expect.objectContaining({
        input: expect.objectContaining({
          Filter: expectedFilter('email', normalizedEmail),
          Limit: 1
        })
      })
    );
  });

  it('does not query Cognito when findUserByEmail receives an empty value', async () => {
    const result = await findUserByEmail('   ');

    expect(result).toBeNull();
    expect(mockSend).not.toHaveBeenCalled();
  });
});
