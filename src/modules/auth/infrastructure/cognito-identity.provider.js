import {
  adminConfirmSignUp,
  adminVerifyUserEmail,
  changePassword,
  changePasswordAsAnAdmin,
  confirmSignUpUser,
  deleteUnverifiedUserByEmail,
  deleteUnverifiedUserBySub,
  extractCognitoAccessToken,
  extractCognitoRefreshToken,
  findUserByEmail,
  forgotPassword,
  inviteUserAsAnAdmin,
  refreshCognitoToken,
  resendInviteUserAsAnAdmin,
  resendVerificationCode,
  signInUser,
  signOutUser,
  signUpUser,
  verifyConfirmationCodeAndResetPassword,
  verifyCognitoToken
} from './cognito.adapter.js';

export function createCognitoIdentityProvider() {
  return {
    signInUser,
    signOutUser,
    signUpUser,
    confirmSignUpUser,
    adminConfirmSignUp,
    adminVerifyEmail: adminVerifyUserEmail,
    deleteUnverifiedUserByEmail,
    findUserByEmail,
    forgotPassword,
    verifyConfirmationCodeAndResetPassword,
    refreshCognitoToken,
    resendVerificationCode,
    changePasswordAsAnAdmin,
    extractAccessToken: extractCognitoAccessToken,
    extractRefreshToken: extractCognitoRefreshToken,
    verifyToken: (cognitoUser) => verifyCognitoToken(cognitoUser)
  };
}

export function createCognitoAdminProvider() {
  return {
    inviteUser: inviteUserAsAnAdmin,
    deleteUnverifiedBySub: deleteUnverifiedUserBySub,
    resendInvite: resendInviteUserAsAnAdmin,
    changePassword,
    extractAccessToken: extractCognitoAccessToken,
    findUserByEmail
  };
}
