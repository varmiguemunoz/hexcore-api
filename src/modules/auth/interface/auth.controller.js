export class AuthController {
  constructor({
    registerCommand,
    loginCommand,
    forgotPasswordCommand,
    sendTokenCommand,
    verifyTokenCommand,
    resetPasswordCommand,
    logoutCommand,
    verifySessionCommand,
    verifyInviteTokenCommand,
    acceptInviteCommand,
    resendVerificationCodeCommand,
    resendForgotPasswordCodeCommand,
    companySetupCommand,
    refreshSessionCommand,
    verifyMfaChallengeCommand,
    setupMfaEnrollmentCommand,
    verifyMfaEnrollmentCommand
  }) {
    this._registerCommand = registerCommand;
    this._loginCommand = loginCommand;
    this._forgotPasswordCommand = forgotPasswordCommand;
    this._sendTokenCommand = sendTokenCommand;
    this._verifyTokenCommand = verifyTokenCommand;
    this._resetPasswordCommand = resetPasswordCommand;
    this._logoutCommand = logoutCommand;
    this._verifySessionCommand = verifySessionCommand;
    this._verifyInviteTokenCommand = verifyInviteTokenCommand;
    this._acceptInviteCommand = acceptInviteCommand;
    this._resendVerificationCodeCommand = resendVerificationCodeCommand;
    this._resendForgotPasswordCodeCommand = resendForgotPasswordCodeCommand;
    this._companySetupCommand = companySetupCommand;
    this._refreshSessionCommand = refreshSessionCommand;
    this._verifyMfaChallengeCommand = verifyMfaChallengeCommand;
    this._setupMfaEnrollmentCommand = setupMfaEnrollmentCommand;
    this._verifyMfaEnrollmentCommand = verifyMfaEnrollmentCommand;

    this.register = this.register.bind(this);
    this.login = this.login.bind(this);
    this.forgotPassword = this.forgotPassword.bind(this);
    this.resetPassword = this.resetPassword.bind(this);
    this.sendToken = this.sendToken.bind(this);
    this.verifyToken = this.verifyToken.bind(this);
    this.logout = this.logout.bind(this);
    this.verify = this.verify.bind(this);
    this.verifyInviteToken = this.verifyInviteToken.bind(this);
    this.acceptInvite = this.acceptInvite.bind(this);
    this.resendVerificationCode = this.resendVerificationCode.bind(this);
    this.resendForgotPasswordCode = this.resendForgotPasswordCode.bind(this);
    this.companySetup = this.companySetup.bind(this);
    this.refreshSession = this.refreshSession.bind(this);
    this.verifyMfaChallenge = this.verifyMfaChallenge.bind(this);
    this.setupMfaEnrollment = this.setupMfaEnrollment.bind(this);
    this.verifyMfaEnrollment = this.verifyMfaEnrollment.bind(this);
  }

  async login(request, reply) {
    const { email, password, deviceId } = request.body;
    const result = await this._loginCommand.execute({ email, password, deviceId });

    if (result.mfaChallengeRequired) {
      return reply.code(200).send({
        success: true,
        message: 'MFA verification required.',
        data: result
      });
    }

    if (result.mfaEnrollmentRequired) {
      return reply.code(200).send({
        success: true,
        message: 'MFA enrollment required.',
        data: result
      });
    }

    return reply.code(200).send({
      success: true,
      message: 'User logged in successfully.',
      data: result
    });
  }

  async register(request, reply) {
    const { email, first_name, last_name, password, phone, role, department } = request.body;

    const user = await this._registerCommand.execute({
      email,
      firstName: first_name,
      lastName: last_name,
      password,
      phone,
      role,
      department
    });

    return reply.code(201).send({
      success: true,
      message: 'User created successfully.',
      data: user
    });
  }

  async forgotPassword(request, reply) {
    const { email } = request.body;
    const user = await this._forgotPasswordCommand.execute({ email });

    return reply.code(200).send({
      success: true,
      message: `Password reset link sent successfully for user ${user.email}`,
      data: { user }
    });
  }

  async resetPassword(request, reply) {
    const { email, newPassword, confirmPassword, verificationCode } = request.body;
    const user = await this._resetPasswordCommand.execute({
      email,
      newPassword,
      confirmPassword,
      verificationCode
    });

    return reply.code(200).send({
      success: true,
      message: 'Password reset successfully',
      data: { user }
    });
  }

  async sendToken(request, reply) {
    const { email } = request.body;
    const user = await this._sendTokenCommand.execute({ email });

    return reply.code(200).send({
      success: true,
      message: `Verification code sent successfully to ${user.email}`,
      data: { user }
    });
  }

  async verifyToken(request, reply) {
    const { email, otp } = request.body;
    const user = await this._verifyTokenCommand.execute({ email, otp });

    return reply.code(200).send({
      success: true,
      message: `Verification code confirmed for user ${user.email}`,
      data: { user }
    });
  }

  async logout(request, reply) {
    const { key, userId, cognitoUser } = request.redisData;
    await this._logoutCommand.execute({ key, userId, cognitoUser });

    return reply.code(200).send({
      success: true,
      message: 'Logout successful'
    });
  }

  async verify(request, reply) {
    const { userId, organizationId } = request.redisData;
    const data = await this._verifySessionCommand.execute({ userId, organizationId });

    return reply.code(200).send({
      success: true,
      message: 'Token is valid',
      data
    });
  }

  async verifyInviteToken(request, reply) {
    const token = request.body?.token ?? request.query?.token;
    const email = request.body?.email ?? request.query?.email;
    const data = await this._verifyInviteTokenCommand.execute({ token, email });

    return reply.code(200).send({
      success: true,
      message: 'Invitation token is valid',
      data
    });
  }

  async acceptInvite(request, reply) {
    const { token, email, password, confirmPassword, code } = request.body;
    await this._acceptInviteCommand.execute({ token, email, password, confirmPassword, code });

    return reply.code(200).send({
      success: true,
      message: 'Account activated successfully. You can now log in.'
    });
  }

  async resendVerificationCode(request, reply) {
    const { email } = request.body;
    await this._resendVerificationCodeCommand.execute({ email });

    return reply.code(200).send({
      success: true,
      message: 'Verification code resent'
    });
  }

  async resendForgotPasswordCode(request, reply) {
    const { email } = request.body;
    await this._resendForgotPasswordCodeCommand.execute({ email });

    return reply.code(200).send({
      success: true,
      message: 'Password reset code resent'
    });
  }

  async companySetup(request, reply) {
    const { companyName, email, adminFirstName, adminLastName, adminEmail, password } = request.body;
    const data = await this._companySetupCommand.execute({
      companyName,
      email,
      adminFirstName,
      adminLastName,
      adminEmail,
      password
    });

    return reply.code(200).send({
      success: true,
      status: 201,
      message: 'Company profile and admin account created successfully',
      data
    });
  }

  async refreshSession(request, reply) {
    const { refreshToken, userId, organizationId } = request.body;

    const result = await this._refreshSessionCommand.execute({ refreshToken, userId, organizationId });

    return reply.code(200).send({
      success: true,
      message: 'Session refreshed successfully',
      data: result
    });
  }

  async verifyMfaChallenge(request, reply) {
    const { tempToken, otp, rememberMe, deviceId } = request.body;
    const data = await this._verifyMfaChallengeCommand.execute({ tempToken, otp, rememberMe, deviceId });

    return reply.code(200).send({
      success: true,
      message: 'MFA verified. Logged in successfully.',
      data
    });
  }

  async setupMfaEnrollment(request, reply) {
    const { tempToken } = request.query;
    const data = await this._setupMfaEnrollmentCommand.execute({ tempToken });

    return reply.code(200).send({
      success: true,
      message: 'MFA setup ready. Scan the QR code with your authenticator app.',
      data
    });
  }

  async verifyMfaEnrollment(request, reply) {
    const { tempToken, otp } = request.body;
    const data = await this._verifyMfaEnrollmentCommand.execute({ tempToken, otp });

    return reply.code(200).send({
      success: true,
      message: 'MFA enrolled successfully. Logged in.',
      data
    });
  }
}
