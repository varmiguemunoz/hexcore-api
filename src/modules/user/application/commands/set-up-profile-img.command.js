import { UserNotFoundError } from '../../domain/user.errors.js';
import { NoFileProvidedError } from '../../../common/domain/common.errors.js';

export class SetUpProfileImgCommand {
  constructor({ userRepository, uploadToS3, deleteFromS3, appLogger, toSafeError }) {
    this._userRepository = userRepository;
    this._uploadToS3 = uploadToS3;
    this._deleteFromS3 = deleteFromS3;
    this._appLogger = appLogger;
    this._toSafeError = toSafeError;
  }

  async execute({ userId, profileImg }) {
    const user = await this._userRepository.findById(userId);
    if (!user) throw new UserNotFoundError(`User with id ${userId} not found`);
    if (!profileImg) throw new NoFileProvidedError('No files uploaded');

    const previousKey = user.avatarS3Key ?? null;

    const newKey = await this._uploadToS3(profileImg);

    try {
      await this._userRepository.updateProfileImg(userId, newKey);
      user.setProfileImgUrl(newKey);
    } catch (dbError) {
      await this._deleteFromS3(newKey).catch((cleanupError) => {
        this._appLogger.error('Failed to rollback uploaded profile image after DB failure', {
          operation: 'app.error',
          userId,
          imageKey: newKey,
          error: this._toSafeError(cleanupError)
        });
      });
      throw dbError;
    }

    if (previousKey) {
      await this._deleteFromS3(previousKey).catch((cleanupError) => {
        this._appLogger.warn('Failed to delete previous profile image', {
          operation: 'app.warning',
          userId,
          previousKey,
          error: this._toSafeError(cleanupError)
        });
      });
    }

    return {
      user: user.toPublicProfile(),
      avatarS3Key: newKey
    };
  }
}
