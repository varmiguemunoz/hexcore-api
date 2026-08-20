/**
 * @typedef {Object} IdentityProvider
 * @property {(email: string, password: string) => Promise<object>} signInUser
 * @property {(refreshToken: string) => Promise<void>} signOutUser
 * @property {(emailOrPayload: string|object, name?: string, firstName?: string,
 *            lastName?: string, ...rest: any[]) => Promise<{cognitoUserId: string}>} signUpUser
 * @property {(email: string, code: string) => Promise<object>} confirmSignUpUser
 * @property {(email: string) => Promise<void>} deleteUnverifiedUserByEmail
 * @property {(email: string) => Promise<object|null>} findUserByEmail
 * @property {(email: string) => Promise<object>} forgotPassword
 * @property {(email: string, code: string, newPassword: string) => Promise<void>}
 *            verifyConfirmationCodeAndResetPassword
 * @property {(refreshToken: string) => Promise<object>} refreshCognitoToken
 * @property {(email: string) => Promise<object>} resendVerificationCode
 * @property {(email: string, newPassword: string) => Promise<void>} changePasswordAsAnAdmin
 * @property {(cognitoUser: object) => string|null} extractAccessToken
 * @property {(cognitoUser: object) => string|null} extractRefreshToken
 * @property {(cognitoUser: object) => Promise<void>} verifyToken
 */

/** Canonical method list — used by the compliance test as the source of truth. */
export const IDENTITY_PROVIDER_METHODS = Object.freeze([
  'signInUser',
  'signOutUser',
  'signUpUser',
  'confirmSignUpUser',
  'deleteUnverifiedUserByEmail',
  'findUserByEmail',
  'forgotPassword',
  'verifyConfirmationCodeAndResetPassword',
  'refreshCognitoToken',
  'resendVerificationCode',
  'changePasswordAsAnAdmin',
  'extractAccessToken',
  'extractRefreshToken',
  'verifyToken'
]);
