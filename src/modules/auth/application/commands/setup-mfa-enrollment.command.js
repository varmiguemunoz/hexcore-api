import { InvalidMfaTempTokenError, MfaAlreadyEnrolledError } from '../../domain/auth.errors.js';

export class SetupMfaEnrollmentCommand {
  constructor({ authRepository, mfaAdapter, mfaChallengeAdapter }) {
    this._authRepository = authRepository;
    this._mfaAdapter = mfaAdapter;
    this._mfaChallengeAdapter = mfaChallengeAdapter;
  }

  async execute({ tempToken }) {
    const pending = await this._mfaChallengeAdapter.getPending(tempToken);
    if (!pending || pending.type !== 'enrollment') throw new InvalidMfaTempTokenError();

    const { userId } = pending;

    const user = await this._authRepository.findById(userId);
    if (!user) throw new InvalidMfaTempTokenError();
    if (user.mfaEnrolled) throw new MfaAlreadyEnrolledError();

    const secret = this._mfaAdapter.generateSecret();
    const encryptedSecret = this._mfaAdapter.encryptSecret(secret);

    await this._mfaChallengeAdapter.storeTotpSecret(tempToken, encryptedSecret);

    const qrCodeUrl = await this._mfaAdapter.generateQrCode(secret, user.email, 'hexcore');

    return {
      qrCodeUrl,
      secret,
      issuer: 'hexcore',
      accountName: user.email
    };
  }
}
