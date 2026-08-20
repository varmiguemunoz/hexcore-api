export class UserController {
  constructor({
    sendMagicLinkCmd,
    verifyMagicLinkCmd,
    selectOrganizationCmd,
    logoutCmd,
    setUpProfileImgCmd,
    getUserByIdCmd
  }) {
    this._sendMagicLink = sendMagicLinkCmd;
    this._verifyMagicLink = verifyMagicLinkCmd;
    this._selectOrganization = selectOrganizationCmd;
    this._logout = logoutCmd;
    this._setUpProfileImg = setUpProfileImgCmd;
    this._getUserById = getUserByIdCmd;

    this.getUserById = this.getUserById.bind(this);
    this.sendMagicLink = this.sendMagicLink.bind(this);
    this.verifyMagicLink = this.verifyMagicLink.bind(this);
    this.selectOrganization = this.selectOrganization.bind(this);
    this.logout = this.logout.bind(this);
    this.setUpProfileImg = this.setUpProfileImg.bind(this);
  }

  async getUserById(request, reply) {
    const { userId } = request.redisData;
    const result = await this._getUserById.execute({ userId });
    return reply.code(200).send({
      success: true,
      message: 'User fetched successfully',
      data: {
        user: result
      }
    });
  }

  async sendMagicLink(request, reply) {
    const { email } = request.body;
    const result = await this._sendMagicLink.execute({ email });
    return reply.code(200).send(result);
  }

  async verifyMagicLink(request, reply) {
    const { email, otp, organizationId } = request.query;
    const result = await this._verifyMagicLink.execute({ email, otp, organizationId });
    return reply.code(200).send(result);
  }

  async setUpProfileImg(request, reply) {
    const { userId } = request.redisData;
    const profileImg = typeof request.file === 'function' ? await request.file() : null;

    const result = await this._setUpProfileImg.execute({ userId, profileImg });
    return reply.code(200).send(result);
  }

  async selectOrganization(request, reply) {
    const { organizationId } = request.body;
    const { userId, key } = request.redisData;
    const result = await this._selectOrganization.execute({ organizationId, userId, key });
    return reply.code(200).send(result);
  }

  async logout(request, reply) {
    const { key, cognitoUser } = request.redisData;
    const result = await this._logout.execute({ key, cognitoUser });
    return reply.code(200).send(result);
  }
}
