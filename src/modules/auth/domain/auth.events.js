export const AuthEvents = {
  userRegistered: (user) => ({
    name: 'auth.user_registered',
    payload: {
      userId: user.id,
      email: user.email,
      fullName: user.fullName
    }
  }),

  userLoggedIn: (user, organizationId) => ({
    name: 'auth.user_logged_in',
    payload: {
      userId: user.id,
      email: user.email,
      organizationId
    }
  }),

  tokenSent: (email, otp) => ({
    name: 'auth.token_sent',
    payload: { email, otp }
  }),

  userVerified: (user) => ({
    name: 'auth.user_verified',
    payload: {
      userId: user.id,
      email: user.email
    }
  }),

  companySetup: (user, organization) => ({
    name: 'auth.company_setup',
    payload: {
      userId: user.id,
      email: user.email,
      organizationId: organization.id
    }
  }),

  userLoggedOut: (userId, sessionKey) => ({
    name: 'auth.user_logged_out',
    payload: { userId, sessionKey }
  }),

  passwordResetSent: (email, resetToken) => ({
    name: 'auth.password_reset_sent',
    payload: { email, resetToken }
  }),

  passwordReset: (userId) => ({
    name: 'auth.password_reset',
    payload: { userId }
  }),

  inviteAccepted: (user, organizationId) => ({
    name: 'auth.invite_accepted',
    payload: {
      userId: user.id,
      email: user.email,
      organizationId
    }
  }),

  mfaVerified: (userId) => ({
    name: 'auth.mfa_verified',
    payload: { userId }
  }),

  mfaEnrolled: (user, organizationId) => ({
    name: 'auth.mfa_enrolled',
    payload: {
      userId: user.id,
      email: user.email,
      organizationId,
      mfaMethod: user.mfaMethod
    }
  }),

  mfaChallengeVerified: (user, organizationId) => ({
    name: 'auth.mfa_challenge_verified',
    payload: {
      userId: user.id,
      email: user.email,
      organizationId
    }
  })
};
