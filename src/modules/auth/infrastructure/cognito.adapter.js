import crypto from 'crypto';
import {
  AdminConfirmSignUpCommand,
  AdminDeleteUserCommand,
  AdminSetUserPasswordCommand,
  AdminUpdateUserAttributesCommand,
  ChangePasswordCommand,
  CognitoIdentityProviderClient,
  ConfirmForgotPasswordCommand,
  ConfirmSignUpCommand,
  ForgotPasswordCommand,
  InitiateAuthCommand,
  RevokeTokenCommand,
  ListUsersCommand,
  ResendConfirmationCodeCommand,
  SignUpCommand
} from '@aws-sdk/client-cognito-identity-provider';
import { CognitoJwtVerifier } from 'aws-jwt-verify';
import { ENV } from '../../../shared/infrastructure/config/env.js';
import { logger } from '../../../shared/infrastructure/logging/logger.js';
import {
  CognitoAuthChallengeError,
  CognitoChangePasswordFailedError,
  CognitoConfigError,
  CognitoSignUpFailedError,
  SessionExpiredError
} from '../domain/auth.errors.js';

// ── Client ────────────────────────────────────────────────────────────────────

const clientConfig = { region: ENV.AWS_REGION };

if (ENV.APP_ENV === 'local') {
  clientConfig.credentials = {
    accessKeyId: ENV.AWS_ACCESS_KEY_ID,
    secretAccessKey: ENV.AWS_SECRET_ACCESS_KEY
  };
}

const cognitoClient = new CognitoIdentityProviderClient(clientConfig);

// ── JWT Verifier ──────────────────────────────────────────────────────────────

let _verifier = null;

function getVerifier() {
  if (!_verifier) {
    _verifier = CognitoJwtVerifier.create({
      userPoolId: ENV.AWS_COGNITO_USER_POOL_ID,
      clientId: ENV.AWS_COGNITO_CLIENT_ID,
      tokenUse: 'access'
    });
  }
  return _verifier;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function escapeCognitoFilter(val) {
  return val.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function getTemporaryPassword() {
  const sets = ['abcdefghijklmnopqrstuvwxyz', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', '0123456789', '!@#$%^&*()_+-=[]{}|;:,.<>?'];

  const password = sets.map((s) => s[crypto.randomInt(0, s.length)]);
  const allChars = sets.join('');

  for (let i = password.length; i < 16; i++) {
    password.push(allChars[crypto.randomInt(0, allChars.length)]);
  }

  for (let i = password.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [password[i], password[j]] = [password[j], password[i]];
  }

  return password.join('');
}

function mapCognitoError(err) {
  const statusMap = {
    NotAuthorizedException: 401,
    InvalidPasswordException: 400,
    InvalidParameterException: 400,
    UsernameExistsException: 409
  };
  let message = err.message ?? 'Cognito error';
  if (String(message).includes('Attributes did not conform to the schema')) {
    message = `${message}. Verify your User Pool has custom attributes configured (for example: roleId, department).`;
  }
  const error = new CognitoSignUpFailedError(message);
  error.statusCode = statusMap[err.name] ?? err.$metadata?.httpStatusCode ?? err.statusCode ?? 500;
  return error;
}

function attributesToObject(attributes = []) {
  return attributes.reduce((acc, attribute) => {
    acc[attribute.Name] = attribute.Value;
    return acc;
  }, {});
}

// ── Auth flows ────────────────────────────────────────────────────────────────

export async function signUpUser(emailOrPayload, name, firstName, lastName, ...rest) {
  if (typeof emailOrPayload === 'object' && emailOrPayload !== null) {
    const payload = emailOrPayload;
    return signUpUser(
      payload.email,
      payload.name,
      payload.firstName,
      payload.lastName,
      payload.role,
      payload.department,
      payload.password,
      payload.companyName
    );
  }

  const email = emailOrPayload;
  let role;
  let department;
  let password;
  let companyName = '';

  if (rest.length === 4) {
    [role, department, password, companyName] = rest;
  } else if (rest.length === 3) {
    [role, department, password] = rest;
  } else {
    throw new CognitoSignUpFailedError('Invalid signUpUser arguments');
  }

  const normalizedEmail = String(email ?? '')
    .trim()
    .toLowerCase();
  const normalizedName = String(name ?? '').trim();
  const normalizedFirstName = String(firstName ?? '').trim();
  const normalizedLastName = String(lastName ?? '').trim();
  const normalizedRole = String(role ?? '').trim();
  const normalizedDepartment = String(department ?? '').trim();
  const normalizedCompanyName = String(companyName ?? '').trim();

  if (!normalizedEmail) throw new CognitoSignUpFailedError('Email is required');
  if (!password) throw new CognitoSignUpFailedError('Password is required');
  if (!normalizedFirstName) throw new CognitoSignUpFailedError('First name is required');
  if (!normalizedLastName) throw new CognitoSignUpFailedError('Last name is required');
  if (!normalizedRole) throw new CognitoSignUpFailedError('Role is required');
  if (!normalizedDepartment) throw new CognitoSignUpFailedError('Department is required');
  if (!normalizedCompanyName) throw new CognitoSignUpFailedError('Company name is required');

  try {
    const result = await cognitoClient.send(
      new SignUpCommand({
        ClientId: ENV.AWS_COGNITO_CLIENT_ID,
        Username: normalizedEmail,
        Password: password,
        UserAttributes: [
          { Name: 'email', Value: normalizedEmail },
          { Name: 'name', Value: normalizedName || `${normalizedFirstName} ${normalizedLastName}` },
          { Name: 'given_name', Value: normalizedFirstName },
          { Name: 'family_name', Value: normalizedLastName },
          { Name: 'custom:role', Value: normalizedRole },
          { Name: 'custom:department', Value: normalizedDepartment },
          { Name: 'custom:companyName', Value: normalizedCompanyName }
        ]
      })
    );
    return { cognitoUserId: result.UserSub };
  } catch (err) {
    throw mapCognitoError(err);
  }
}

export async function confirmSignUpUser(email, code) {
  try {
    await cognitoClient.send(
      new ConfirmSignUpCommand({
        ClientId: ENV.AWS_COGNITO_CLIENT_ID,
        Username: email,
        ConfirmationCode: code,
        ForceAliasCreation: true
      })
    );
  } catch (err) {
    throw mapCognitoError(err);
  }
}

export async function adminConfirmSignUp(email) {
  try {
    await cognitoClient.send(
      new AdminConfirmSignUpCommand({
        UserPoolId: ENV.AWS_COGNITO_USER_POOL_ID,
        Username: email
      })
    );
  } catch (err) {
    // Already confirmed is not an error in this context — the goal (confirmed user) is already met.
    const isAlreadyConfirmed = (msg) =>
      String(msg).includes('already confirmed') || String(msg).includes('Current status is CONFIRMED');
    if (err.name === 'InvalidParameterException' && isAlreadyConfirmed(err.message)) return;
    if (err.name === 'NotAuthorizedException' && isAlreadyConfirmed(err.message)) return;
    throw mapCognitoError(err);
  }
}

export async function signInUser(email, password) {
  const result = await cognitoClient
    .send(
      new InitiateAuthCommand({
        AuthFlow: 'USER_PASSWORD_AUTH',
        ClientId: ENV.AWS_COGNITO_CLIENT_ID,
        AuthParameters: { USERNAME: email, PASSWORD: password }
      })
    )
    .catch((err) => {
      if (
        (err.name === 'InvalidParameterException' && String(err.message).includes('Auth flow not enabled')) ||
        (err.name === 'NotAuthorizedException' && String(err.message).includes('Initiate auth not authorized'))
      ) {
        throw new CognitoConfigError(
          'Cognito App Client is not configured for USER_PASSWORD_AUTH. ' +
            'Enable ALLOW_USER_PASSWORD_AUTH on the App Client in every environment.'
        );
      }
      if (err.name === 'NotAuthorizedException' && String(err.message).includes('Unable to verify secret hash')) {
        throw new CognitoConfigError(
          'Cognito App Client has a client secret, but this service does not compute SECRET_HASH for InitiateAuth/SignUp. ' +
            'Remove the client secret from the App Client, or extend the adapter to compute and pass SECRET_HASH for username-keyed commands.'
        );
      }
      throw mapCognitoError(err);
    });

  if (!result.AuthenticationResult) {
    throw new CognitoAuthChallengeError(result.ChallengeName);
  }

  return result.AuthenticationResult;
}

export async function signOutUser(refreshToken) {
  if (!refreshToken) return;
  try {
    await cognitoClient.send(
      new RevokeTokenCommand({
        Token: refreshToken,
        ClientId: ENV.AWS_COGNITO_CLIENT_ID,
        ...(ENV.AWS_COGNITO_CLIENT_SECRET && { ClientSecret: ENV.AWS_COGNITO_CLIENT_SECRET })
      })
    );
  } catch (err) {
    // Best-effort: still delete the local session even if Cognito revocation fails
    logger.warn({ err: err?.name ?? err?.message }, '[cognito.signOutUser] RevokeToken failed');
  }
}

export function extractCognitoAccessToken(cognitoUser) {
  if (!cognitoUser) return null;
  return cognitoUser.AccessToken ?? cognitoUser.accessToken?.jwtToken ?? null;
}

export function extractCognitoRefreshToken(cognitoUser) {
  if (!cognitoUser) return null;
  return cognitoUser.RefreshToken ?? cognitoUser.refreshToken?.token ?? null;
}

export async function verifyCognitoToken(cognitoUser) {
  const token = extractCognitoAccessToken(cognitoUser);
  if (!token) throw new SessionExpiredError();
  try {
    await getVerifier().verify(token);
  } catch {
    throw new SessionExpiredError();
  }
}

export async function forgotPassword(email) {
  try {
    return await cognitoClient.send(
      new ForgotPasswordCommand({
        ClientId: ENV.AWS_COGNITO_CLIENT_ID,
        Username: email
      })
    );
  } catch (err) {
    throw mapCognitoError(err);
  }
}

export async function verifyConfirmationCodeAndResetPassword(email, code, newPassword) {
  try {
    await cognitoClient.send(
      new ConfirmForgotPasswordCommand({
        ClientId: ENV.AWS_COGNITO_CLIENT_ID,
        Username: email,
        ConfirmationCode: code,
        Password: newPassword
      })
    );
  } catch (err) {
    throw mapCognitoError(err);
  }
}

export async function refreshCognitoToken(refreshToken) {
  try {
    const result = await cognitoClient.send(
      new InitiateAuthCommand({
        AuthFlow: 'REFRESH_TOKEN_AUTH',
        ClientId: ENV.AWS_COGNITO_CLIENT_ID,
        AuthParameters: {
          REFRESH_TOKEN: refreshToken
        }
      })
    );
    if (!result.AuthenticationResult) {
      throw new CognitoAuthChallengeError(result.ChallengeName);
    }
    return result.AuthenticationResult;
  } catch (err) {
    if (err instanceof CognitoAuthChallengeError) throw err;
    throw mapCognitoError(err);
  }
}

export async function resendVerificationCode(email) {
  try {
    return await cognitoClient.send(
      new ResendConfirmationCodeCommand({
        ClientId: ENV.AWS_COGNITO_CLIENT_ID,
        Username: email
      })
    );
  } catch (err) {
    throw mapCognitoError(err);
  }
}

export async function changePasswordAsAnAdmin(email, newPassword) {
  try {
    await cognitoClient.send(
      new AdminSetUserPasswordCommand({
        UserPoolId: ENV.AWS_COGNITO_USER_POOL_ID,
        Username: email,
        Password: newPassword,
        Permanent: true
      })
    );
  } catch (err) {
    throw mapCognitoError(err);
  }
}

export async function findUserByEmail(email) {
  const normalizedEmail = String(email ?? '')
    .trim()
    .toLowerCase();
  if (!normalizedEmail) return null;

  const escapedEmail = escapeCognitoFilter(normalizedEmail);

  try {
    const { Users = [] } = await cognitoClient.send(
      new ListUsersCommand({
        UserPoolId: ENV.AWS_COGNITO_USER_POOL_ID,
        Filter: `email = "${escapedEmail}"`,
        Limit: 1
      })
    );

    if (!Users.length) return null;

    const user = Users[0];
    const attributes = attributesToObject(user.Attributes);

    return {
      username: user.Username,
      status: user.UserStatus,
      sub: attributes.sub ?? null,
      email: attributes.email ?? normalizedEmail,
      emailVerified: attributes.email_verified === 'true',
      name: attributes.name ?? null,
      cognitoUserId: attributes.sub ?? user.Username ?? null,
      firstName: attributes['custom:firstname'] ?? attributes.given_name ?? null,
      lastName: attributes['custom:lastname'] ?? attributes.family_name ?? null,
      phone: attributes.phone_number ?? null,
      role: attributes['custom:role'] ?? attributes['custom:roleId'] ?? null,
      department: attributes['custom:department'] ?? null,
      companyName: attributes['custom:companyName'] ?? null,
      enabled: Boolean(user.Enabled),
      createdAt: user.UserCreateDate ?? null,
      updatedAt: user.UserLastModifiedDate ?? null
    };
  } catch (err) {
    throw mapCognitoError(err);
  }
}

export async function adminVerifyUserEmail(email) {
  try {
    await cognitoClient.send(
      new AdminUpdateUserAttributesCommand({
        UserPoolId: ENV.AWS_COGNITO_USER_POOL_ID,
        Username: email,
        UserAttributes: [{ Name: 'email_verified', Value: 'true' }]
      })
    );
  } catch (err) {
    throw mapCognitoError(err);
  }
}

export async function deleteUnverifiedUserByEmail(email) {
  const escapedEmail = escapeCognitoFilter(
    String(email ?? '')
      .trim()
      .toLowerCase()
  );

  const { Users = [] } = await cognitoClient.send(
    new ListUsersCommand({
      UserPoolId: ENV.AWS_COGNITO_USER_POOL_ID,
      Filter: `email = "${escapedEmail}"`,
      Limit: 1
    })
  );

  if (!Users.length) return;
  if (Users[0].UserStatus !== 'UNCONFIRMED') return;

  await cognitoClient.send(
    new AdminDeleteUserCommand({
      UserPoolId: ENV.AWS_COGNITO_USER_POOL_ID,
      Username: Users[0].Username
    })
  );
}

export async function deleteUnverifiedUserBySub(sub) {
  if (!sub) return;

  const escapedSub = escapeCognitoFilter(String(sub));

  const { Users = [] } = await cognitoClient.send(
    new ListUsersCommand({
      UserPoolId: ENV.AWS_COGNITO_USER_POOL_ID,
      Filter: `sub = "${escapedSub}"`,
      Limit: 1
    })
  );

  if (!Users.length) return;
  if (Users[0].UserStatus !== 'UNCONFIRMED') return;

  await cognitoClient.send(
    new AdminDeleteUserCommand({
      UserPoolId: ENV.AWS_COGNITO_USER_POOL_ID,
      Username: Users[0].Username
    })
  );
}

export async function inviteUserAsAnAdmin(email, name, roleId = 'admin', clientMetadata = {}) {
  try {
    const result = await cognitoClient.send(
      new SignUpCommand({
        ClientId: ENV.AWS_COGNITO_CLIENT_ID,
        Username: email,
        Password: getTemporaryPassword(),
        UserAttributes: [
          { Name: 'email', Value: email },
          { Name: 'name', Value: name },
          { Name: 'custom:roleId', Value: roleId }
        ],
        ClientMetadata: clientMetadata
      })
    );
    return { cognitoUserId: result.UserSub };
  } catch (err) {
    throw mapCognitoError(err);
  }
}

export async function resendInviteUserAsAnAdmin(email, clientMetadata = {}) {
  try {
    return await cognitoClient.send(
      new ResendConfirmationCodeCommand({
        ClientId: ENV.AWS_COGNITO_CLIENT_ID,
        Username: email,
        ClientMetadata: clientMetadata
      })
    );
  } catch (err) {
    throw mapCognitoError(err);
  }
}

export async function changePassword(oldPassword, newPassword, accessToken) {
  try {
    if (!accessToken) throw new SessionExpiredError();
    await cognitoClient.send(
      new ChangePasswordCommand({
        PreviousPassword: oldPassword,
        ProposedPassword: newPassword,
        AccessToken: accessToken
      })
    );
  } catch (err) {
    if (err instanceof SessionExpiredError) throw err;
    switch (err.name) {
      case 'NotAuthorizedException':
        throw new CognitoChangePasswordFailedError('Current password is incorrect.');
      case 'LimitExceededException':
        throw new CognitoChangePasswordFailedError('Too many attempts. Please try again later.');
      case 'InvalidPasswordException':
        throw new CognitoChangePasswordFailedError('New password does not meet complexity requirements.');
      case 'ExpiredTokenException':
        throw new SessionExpiredError();
      default:
        throw new CognitoChangePasswordFailedError();
    }
  }
}
