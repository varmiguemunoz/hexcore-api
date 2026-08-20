import { validate } from '../../../shared/middlewares/validate.middleware.js';
import { authValidations } from './auth.validation.js';

export function createAuthRouter({ controller, validateAuth }) {
  return async function authRoutes(fastify) {
    fastify.post('/create-user', {
      preHandler: validate(authValidations.register),
      handler: controller.register
    });

    fastify.post('/login', {
      preHandler: validate(authValidations.login),
      handler: controller.login
    });

    fastify.post('/forgot-password', {
      preHandler: validate(authValidations.forgotPassword),
      handler: controller.forgotPassword
    });

    fastify.post('/reset-password', {
      preHandler: validate(authValidations.resetPassword),
      handler: controller.resetPassword
    });

    fastify.post('/send-token', {
      preHandler: validate(authValidations.sendMfaToken),
      handler: controller.sendToken
    });

    fastify.post('/verify-token', {
      preHandler: validate(authValidations.verifyToken),
      handler: controller.verifyToken
    });

    fastify.post('/logout', {
      preHandler: validateAuth,
      handler: controller.logout
    });

    fastify.get('/verify', {
      preHandler: validateAuth,
      handler: controller.verify
    });

    fastify.get('/verify-invite-token', {
      preHandler: validate(authValidations.verifyInvite, 'query'),
      handler: controller.verifyInviteToken
    });

    fastify.post('/verify-invite-token', {
      preHandler: validate(authValidations.verifyInvite),
      handler: controller.verifyInviteToken
    });

    fastify.post('/accept-invite', {
      preHandler: validate(authValidations.acceptInvite),
      handler: controller.acceptInvite
    });

    fastify.post('/resend-verification-code', {
      preHandler: validate(authValidations.resendCode),
      handler: controller.resendVerificationCode
    });

    fastify.post('/resend-forgot-password-code', {
      preHandler: validate(authValidations.resendCode),
      handler: controller.resendForgotPasswordCode
    });

    fastify.post('/company-setup', {
      preHandler: validate(authValidations.companySetup),
      handler: controller.companySetup
    });

    fastify.post('/refresh-session', {
      preHandler: validate(authValidations.refreshSession),
      handler: controller.refreshSession
    });

    fastify.post('/mfa/challenge/verify', {
      preHandler: validate(authValidations.verifyMfaChallenge),
      handler: controller.verifyMfaChallenge
    });

    fastify.get('/mfa/enroll/setup', {
      preHandler: validate(authValidations.setupMfaEnrollment, 'query'),
      handler: controller.setupMfaEnrollment
    });

    fastify.post('/mfa/enroll/verify', {
      preHandler: validate(authValidations.verifyMfaEnrollment),
      handler: controller.verifyMfaEnrollment
    });
  };
}
