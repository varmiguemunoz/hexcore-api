import { describe, it, expect } from 'vitest';
import { createCognitoIdentityProvider } from '../cognito-identity.provider.js';
import { IDENTITY_PROVIDER_METHODS } from '../../../../shared/domain/identity-provider.port.js';

describe('CognitoIdentityProvider port compliance', () => {
  const provider = createCognitoIdentityProvider();

  it.each(IDENTITY_PROVIDER_METHODS)('exposes %s as a function', (methodName) => {
    expect(typeof provider[methodName]).toBe('function');
  });

  it('does not expose methods outside the port contract', () => {
    const extras = Object.keys(provider).filter((k) => !IDENTITY_PROVIDER_METHODS.includes(k));
    expect(extras).toEqual([]);
  });
});
