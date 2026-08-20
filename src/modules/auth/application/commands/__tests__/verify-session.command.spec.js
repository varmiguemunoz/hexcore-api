import { describe, expect, it, vi } from 'vitest';
import { VerifySessionCommand } from '../verify-session.command.js';
import { UserInactiveError, UserNotFoundError } from '../../../domain/auth.errors.js';

function makeUser(overrides = {}) {
  return {
    id: 1,
    assertCanLogin: vi.fn(),
    toPublicProfile: vi.fn().mockReturnValue({ id: 1, email: 'user@example.com' }),
    ...overrides
  };
}

describe('VerifySessionCommand', () => {
  it('uses repository method to resolve active organization context', async () => {
    const user = makeUser();
    const authRepository = {
      findById: vi.fn().mockResolvedValue(user),
      findActiveOrganizationContextById: vi
        .fn()
        .mockResolvedValue({ id: 99, companyName: 'hexcore', businessType: 'Legal', timezone: 'UTC' })
    };

    const command = new VerifySessionCommand({ authRepository });
    const result = await command.execute({ userId: 1, organizationId: 99 });

    expect(authRepository.findActiveOrganizationContextById).toHaveBeenCalledWith(99);
    expect(result).toEqual({
      valid: true,
      user: { id: 1, email: 'user@example.com' },
      organization: { id: 99, companyName: 'hexcore', businessType: 'Legal', timezone: 'UTC' }
    });
  });

  it('throws when user does not exist', async () => {
    const command = new VerifySessionCommand({
      authRepository: {
        findById: vi.fn().mockResolvedValue(null),
        findActiveOrganizationContextById: vi.fn()
      }
    });

    await expect(command.execute({ userId: 1, organizationId: 99 })).rejects.toBeInstanceOf(UserNotFoundError);
  });

  it('throws when organization context is invalid', async () => {
    const command = new VerifySessionCommand({
      authRepository: {
        findById: vi.fn().mockResolvedValue(makeUser()),
        findActiveOrganizationContextById: vi.fn().mockResolvedValue(null)
      }
    });

    await expect(command.execute({ userId: 1, organizationId: 99 })).rejects.toBeInstanceOf(UserInactiveError);
  });
});
