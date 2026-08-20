import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RegisterCommand } from '../register.command.js';

function makeAuthRepository(overrides = {}) {
  return {
    existsByEmail: vi.fn().mockResolvedValue(false),
    create: vi.fn().mockResolvedValue({
      id: 1,
      email: 'user@example.com',
      toPublicProfile: vi.fn().mockReturnValue({ id: 1, email: 'user@example.com' })
    }),
    ...overrides
  };
}

function makeIdentityProvider(overrides = {}) {
  return {
    signUpUser: vi.fn().mockResolvedValue({ cognitoUserId: 'cognito-123' }),
    deleteUnverifiedUserByEmail: vi.fn().mockResolvedValue(undefined),
    ...overrides
  };
}

function makeEventBus() {
  return { publish: vi.fn().mockResolvedValue(undefined) };
}

function makeUnitOfWork() {
  return { run: (fn) => fn({}) };
}

describe('RegisterCommand', () => {
  let authRepository;
  let identityProvider;
  let eventBus;
  let cmd;

  beforeEach(() => {
    authRepository = makeAuthRepository();
    identityProvider = makeIdentityProvider();
    eventBus = makeEventBus();
    cmd = new RegisterCommand({
      authRepository,
      identityProvider,
      eventBus,
      unitOfWork: makeUnitOfWork()
    });
  });

  it('calls identityProvider.signUpUser (not a raw callback)', async () => {
    await cmd.execute({
      email: 'User@Example.com',
      firstName: 'John',
      lastName: 'Doe',
      password: 'secret',
      phone: '555-1234',
      role: 'member',
      department: 'Engineering'
    });

    expect(identityProvider.signUpUser).toHaveBeenCalledOnce();
    expect(identityProvider.signUpUser).toHaveBeenCalledWith(
      'user@example.com',
      'John Doe',
      'John',
      'Doe',
      '555-1234',
      'member',
      'Engineering',
      'secret'
    );
  });

  it('calls identityProvider.deleteUnverifiedUserByEmail when DB creation fails', async () => {
    const dbError = new Error('DB down');
    authRepository.create = vi.fn().mockRejectedValue(dbError);

    await expect(
      cmd.execute({
        email: 'user@example.com',
        firstName: 'John',
        lastName: 'Doe',
        password: 'secret',
        phone: null,
        role: 'member',
        department: null
      })
    ).rejects.toThrow('DB down');

    expect(identityProvider.deleteUnverifiedUserByEmail).toHaveBeenCalledWith('user@example.com');
  });
});
