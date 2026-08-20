export class AuthResponseMapper {
  static toUserProfile(user) {
    return user.toPublicProfile();
  }

  static toLoginResponse({
    token,
    refreshToken,
    user,
    organization,
    permissions,
    roleKey,
    roleLabel,
    mfaGraceWarning = false,
    daysRemaining = null,
    enrollmentToken = null
  }) {
    const response = {
      token,
      refreshToken,
      user: user.toPublicProfile(),
      organization,
      permissions,
      roleKey,
      roleLabel
    };

    if (mfaGraceWarning) {
      response.mfaGraceWarning = true;
      response.mfaDaysRemaining = daysRemaining;
      if (enrollmentToken) response.enrollmentToken = enrollmentToken;
    }

    return response;
  }

  static toMfaChallengeRequiredResponse(tempToken) {
    return { mfaChallengeRequired: true, tempToken };
  }

  static toMfaEnrollmentRequiredResponse(tempToken) {
    return { mfaEnrollmentRequired: true, tempToken };
  }

  static toVerifySessionResponse(user, organization) {
    return {
      valid: true,
      user: user.toPublicProfile(),
      organization
    };
  }

  static toInviteTokenResponse(user, organizationId) {
    return {
      user: user.toPublicProfile(),
      organizationId
    };
  }

  static toCompanySetupResponse(user, organization) {
    return {
      user: user.toPublicProfile(),
      organization
    };
  }

  static toRefreshSessionResponse({ token, refreshToken, organization, permissions, roleKey, roleLabel }) {
    return {
      token,
      refreshToken,
      user: {},
      organization,
      permissions,
      roleKey,
      roleLabel
    };
  }
}
